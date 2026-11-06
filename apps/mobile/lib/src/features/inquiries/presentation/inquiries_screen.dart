import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/shimmer_box.dart';
import 'package:avtoline_mobile/src/app/widgets/sign_in_required_view.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_feedback.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/inquiries_controller.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/inquiries_providers.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/widgets/inquiry_stage_label.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/widgets/inquiry_thread_tile.dart';
import 'package:avtoline_mobile/src/features/inquiries/realtime/inquiry_realtime_client.dart';

class InquiriesScreen extends ConsumerStatefulWidget {
  const InquiriesScreen({super.key});
  @override
  ConsumerState<InquiriesScreen> createState() => _InquiriesScreenState();
}

class _InquiriesScreenState extends ConsumerState<InquiriesScreen> {
  late final InquiriesController _controller;
  late final InquiryRealtimeClient _realtime;
  SessionStatus? _lastKnownStatus;
  bool _countsRequested = false;

  @override
  void initState() {
    super.initState();
    _controller = InquiriesController(
      ref.read(inquiriesRepositoryProvider),
      ref.read(dealerInquiryRepositoryProvider),
    )..addListener(_refresh);
    _realtime = InquiryRealtimeClient(
      ref.read(inquiriesRepositoryProvider),
      ref.read(appEnvironmentProvider).apiBaseUri,
      onInquiryChanged: _controller.load,
    );
    // No load/connect call here — build() below handles both "already
    // signed in when this screen first mounts" and "signs in later via the
    // SignInRequiredView gate" uniformly, via the _lastKnownStatus
    // transition check (starts null, so the very first build already
    // counts as a transition if already authenticated).
  }

  void _loadAndConnect() {
    Future<void>.microtask(_controller.load);
    Future<void>.microtask(_realtime.start);
  }

  void _refresh() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    _controller
      ..removeListener(_refresh)
      ..dispose();
    _realtime.stop();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    // NOT ref.listen(sessionControllerProvider, (previous, next) => ...):
    // sessionControllerProvider is a ChangeNotifierProvider, so Riverpod
    // hands that callback the *same* SessionController instance as both
    // `previous` and `next` (it mutates in place — notifyListeners() doesn't
    // create a new object), so previous.status and next.status always read
    // identically and a "just became authenticated" check built on them can
    // never fire (confirmed empirically while fixing the identical bug in
    // FavoritesListScreen). .select() does real value-equality diffing
    // (SessionStatus is an enum), so comparing against a manually-tracked
    // last-seen status is what actually detects the transition.
    final status = ref.watch(
      sessionControllerProvider.select((session) => session.status),
    );
    if (_lastKnownStatus != SessionStatus.authenticated &&
        status == SessionStatus.authenticated) {
      _loadAndConnect();
    }
    _lastKnownStatus = status;
    final authenticated = status == SessionStatus.authenticated;
    final dealer = authenticated &&
        ref.watch(sessionControllerProvider.select((s) => s.user?.role)) == 'DEALER';
    if (dealer && !_countsRequested) {
      _countsRequested = true;
      Future<void>.microtask(_controller.loadStageCounts);
    }
    return Scaffold(
      appBar: AppBar(
        title: Text(context.l10n.inquiriesTitle),
        actions: [
          if (dealer)
            TextButton.icon(
              key: const Key('inquiriesReplyTemplates'),
              onPressed: () => const ReplyTemplatesRoute().push<void>(context),
              icon: const Icon(Icons.quickreply_outlined, size: 18),
              label: Text(context.l10n.replyTemplatesShort),
            ),
        ],
      ),
      body: authenticated
          ? Column(
              children: [
                if (dealer) _StageFilter(controller: _controller),
                Expanded(child: _body()),
              ],
            )
          : SignInRequiredView(
              onSignIn: () => const OtpRoute().push<void>(context),
            ),
    );
  }

  Widget _body() {
    if (_controller.loading && _controller.page == null) {
      return const _InquiriesSkeleton();
    }
    if (_controller.failure case final failure? when _controller.page == null) {
      return CatalogMessage(
        icon: failure is NetworkFailure ? Icons.wifi_off : Icons.error_outline,
        title: failure is NetworkFailure
            ? context.l10n.catalogOfflineTitle
            : context.l10n.inquiriesErrorTitle,
        actionLabel: context.l10n.catalogRetry,
        onAction: _controller.load,
      );
    }
    final page = _controller.page;
    if (page == null || page.items.isEmpty) {
      return CatalogMessage(
        icon: Icons.chat_bubble_outline,
        title: context.l10n.inquiriesEmpty,
        actionLabel: context.l10n.catalogRetry,
        onAction: _controller.load,
      );
    }
    return RefreshIndicator(
      onRefresh: _controller.load,
      child: ListView.separated(
        padding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.md,
          vertical: AppSpacing.sm,
        ),
        itemCount: page.items.length + (page.hasNextPage ? 1 : 0),
        separatorBuilder: (_, _) => const Divider(height: 1),
        itemBuilder: (context, index) {
          if (index == page.items.length) {
            return Padding(
              padding: const EdgeInsets.symmetric(vertical: AppSpacing.sm),
              child: Center(
                child: TextButton(
                  onPressed: _controller.loadingMore
                      ? null
                      : _controller.loadMore,
                  child: Text(context.l10n.catalogLoadMore),
                ),
              ),
            );
          }
          final thread = page.items[index];
          return InquiryThreadTile(
            thread: thread,
            onTap: () async {
              await InquiryDetailRoute(
                inquiryId: thread.id,
              ).push<void>(context);
              _controller.markThreadRead(thread.id);
              // The salon may have changed the stage in the thread.
              if (thread.dealerStage != null) {
                await _controller.load();
                await _controller.loadStageCounts();
              }
            },
          );
        },
      ),
    );
  }
}

/// Mirrors the shape dashboard's own row skeleton uses (a 56px thumbnail +
/// two text lines) so the full list's loading state looks like the same
/// feature as the dashboard's "Recent Inquiries" preview, not a generic
/// spinner.
class _InquiriesSkeleton extends StatelessWidget {
  const _InquiriesSkeleton();

  static const _rows = 6;

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: ListView.separated(
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.md,
        vertical: AppSpacing.sm,
      ),
      itemCount: _rows,
      separatorBuilder: (_, _) => const Divider(height: 1),
      itemBuilder: (context, index) => Padding(
        padding: const EdgeInsets.symmetric(vertical: AppSpacing.xs),
        child: Row(
          children: [
            const ShimmerBox(width: 56, height: 56, borderRadius: AppRadii.sm),
            const SizedBox(width: AppSpacing.sm),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: const [
                  ShimmerBox(height: 14, width: 160),
                  SizedBox(height: AppSpacing.xs),
                  ShimmerBox(height: 12, width: 220),
                ],
              ),
            ),
          ],
        ),
      ),
    ),
  );
}

/// The salon's stage filter with counts — web's inquiry tabs.
class _StageFilter extends StatelessWidget {
  const _StageFilter({required this.controller});

  final InquiriesController controller;

  @override
  Widget build(BuildContext context) {
    final counts = controller.stageCounts;
    String label(InquiryDealerStage s) => counts == null
        ? inquiryStageLabel(context, s)
        : context.l10n.inquiryStageWithCount(inquiryStageLabel(context, s), counts[s] ?? 0);
    return SizedBox(
      height: 48,
      child: ListView(
        key: const Key('inquiryStageFilter'),
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: AppSpacing.md, vertical: AppSpacing.xs),
        children: [
          ChoiceChip(
            label: Text(context.l10n.inquiryStageAll),
            selected: controller.stage == null,
            onSelected: (_) => controller.selectStage(null),
          ),
          for (final s in InquiryDealerStage.values) ...[
            const SizedBox(width: AppSpacing.xs),
            ChoiceChip(
              label: Text(label(s)),
              selected: controller.stage == s,
              onSelected: (_) => controller.selectStage(s),
            ),
          ],
        ],
      ),
    );
  }
}
