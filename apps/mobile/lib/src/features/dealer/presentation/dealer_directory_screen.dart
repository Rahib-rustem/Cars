import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/shimmer_box.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_feedback.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_summary.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/dealer_directory_controller.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/dealer_providers.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/widgets/dealer_grid_card.dart';

/// Mirrors web's `/avtosalonlar` — a searchable, paginated directory of
/// every public dealer. Reachable only via a listing's own dealer card
/// before this screen existed; nothing in the app let a buyer browse
/// dealers on their own.
class DealerDirectoryScreen extends ConsumerStatefulWidget {
  const DealerDirectoryScreen({super.key});

  @override
  ConsumerState<DealerDirectoryScreen> createState() =>
      _DealerDirectoryScreenState();
}

class _DealerDirectoryScreenState extends ConsumerState<DealerDirectoryScreen> {
  late final DealerDirectoryController _controller;
  final _scrollController = ScrollController();
  final _searchController = TextEditingController();
  Timer? _debounce;

  static const _loadMoreThreshold = 600.0;

  @override
  void initState() {
    super.initState();
    _controller = DealerDirectoryController(ref.read(dealerRepositoryProvider))
      ..addListener(_refresh);
    _scrollController.addListener(_maybeLoadMore);
    Future<void>.microtask(_controller.load);
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _searchController.dispose();
    _scrollController
      ..removeListener(_maybeLoadMore)
      ..dispose();
    _controller
      ..removeListener(_refresh)
      ..dispose();
    super.dispose();
  }

  void _refresh() {
    if (mounted) setState(() {});
  }

  void _maybeLoadMore() {
    if (!_scrollController.hasClients) return;
    final position = _scrollController.position;
    if (position.pixels >= position.maxScrollExtent - _loadMoreThreshold) {
      _controller.loadMore();
    }
  }

  void _onSearchChanged(String value) {
    _debounce?.cancel();
    _debounce = Timer(
      const Duration(milliseconds: 350),
      () => _controller.applySearch(value),
    );
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: Text(context.l10n.autoServicesTitle),
      bottom: PreferredSize(
        preferredSize: const Size.fromHeight(56),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(
            AppSpacing.md,
            0,
            AppSpacing.md,
            AppSpacing.sm,
          ),
          child: TextField(
            controller: _searchController,
            onChanged: _onSearchChanged,
            decoration: InputDecoration(
              isDense: true,
              prefixIcon: const Icon(Icons.search, size: 18),
              hintText: context.l10n.dealerDirectorySearchHint,
            ),
          ),
        ),
      ),
    ),
    body: SafeArea(child: _body()),
  );

  Widget _body() {
    if (_controller.loading && _controller.page == null) {
      return const _DealerDirectorySkeleton();
    }
    if (_controller.failure case final failure? when _controller.page == null) {
      return CatalogMessage(
        icon: failure is NetworkFailure ? Icons.wifi_off : Icons.error_outline,
        title: failure is NetworkFailure
            ? context.l10n.catalogOfflineTitle
            : context.l10n.dealerDirectoryErrorTitle,
        actionLabel: context.l10n.catalogRetry,
        onAction: _controller.load,
      );
    }
    final items = _controller.page?.items ?? const [];
    if (items.isEmpty) {
      return ListView(
        controller: _scrollController,
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(AppSpacing.md),
        children: [
          const _AutoServicesHeader(),
          const SizedBox(height: AppSpacing.lg),
          CatalogMessage(
            icon: Icons.storefront_outlined,
            title: context.l10n.dealerDirectoryEmptyTitle,
            actionLabel: context.l10n.catalogRetry,
            onAction: _controller.load,
          ),
        ],
      );
    }
    // 2-column grid (§7) — tunel.az-style directory browsing, own card design
    // (no follower/share stats — D7: "tunel kopyalanmır").
    return RefreshIndicator(
      onRefresh: _controller.load,
      child: CustomScrollView(
        controller: _scrollController,
        physics: const AlwaysScrollableScrollPhysics(),
        slivers: [
          const SliverPadding(
            padding: EdgeInsets.fromLTRB(
              AppSpacing.md,
              AppSpacing.md,
              AppSpacing.md,
              0,
            ),
            sliver: SliverToBoxAdapter(child: _AutoServicesHeader()),
          ),
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(
              AppSpacing.md,
              AppSpacing.lg,
              AppSpacing.md,
              AppSpacing.md,
            ),
            // Row-paired, not a fixed-aspect-ratio SliverGrid: a uniform
            // cell height forced every card to either overflow (rich
            // dealers — long name + official label + description +
            // address) or sit in a sea of empty space (sparse ones), and
            // no single ratio fit both (2026-09-05, istifadəçi first
            // "BOTTOM OVERFLOWED", then "boş yer qalmasın" once the ratio
            // was widened to fix that). Each row instead sizes itself to
            // its own taller card via `IntrinsicHeight` — a card can never
            // overflow (there's no external height forced on it) and a
            // short card next to a tall one stretches only as far as that
            // one actual neighbor needs, not a global worst case.
            sliver: SliverList(
              delegate: SliverChildBuilderDelegate((context, rowIndex) {
                final rowCount = (items.length / 2).ceil();
                final leftIndex = rowIndex * 2;
                final rightIndex = leftIndex + 1;
                return Padding(
                  padding: EdgeInsets.only(
                    bottom: rowIndex == rowCount - 1 ? 0 : AppSpacing.sm,
                  ),
                  child: IntrinsicHeight(
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Expanded(child: _card(context, items[leftIndex])),
                        const SizedBox(width: AppSpacing.sm),
                        Expanded(
                          child: rightIndex < items.length
                              ? _card(context, items[rightIndex])
                              : const SizedBox.shrink(),
                        ),
                      ],
                    ),
                  ),
                );
              }, childCount: (items.length / 2).ceil()),
            ),
          ),
          if (_controller.loadingMore)
            const SliverToBoxAdapter(
              child: Padding(
                padding: EdgeInsets.only(bottom: AppSpacing.lg),
                child: Center(
                  child: SizedBox(
                    width: 24,
                    height: 24,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _card(BuildContext context, DealerSummary dealer) => DealerGridCard(
    companyName: dealer.companyName,
    tagline: dealer.tagline,
    description: dealer.description,
    official: dealer.officialRepresentative,
    logoUrl: dealer.logoUrl,
    coverPhotoUrl: dealer.coverPhotoUrl,
    address: dealer.address,
    city: dealer.city,
    activeListingCount: dealer.activeListingCount,
    onTap: () => DealerDetailRoute(slug: dealer.slug).push(context),
  );
}

/// tunel.az üslubunda banner + kateqoriya tab-ları. Yalnız "Avtosalon" aktivdir;
/// qalanları "tezliklə". CTA → müraciət forması.
class _AutoServicesHeader extends StatelessWidget {
  const _AutoServicesHeader();

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tabs = [
      (context.l10n.dealerDirectoryTitle, true),
      (context.l10n.autoServicesTabStore, false),
      (context.l10n.autoServicesTabService, false),
      (context.l10n.autoServicesTabRental, false),
    ];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          padding: const EdgeInsets.all(AppSpacing.md),
          decoration: BoxDecoration(
            color: scheme.inverseSurface,
            borderRadius: BorderRadius.circular(16),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                context.l10n.autoServicesBannerTitle,
                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  color: scheme.onInverseSurface,
                  fontWeight: FontWeight.bold,
                ),
              ),
              const SizedBox(height: AppSpacing.xs),
              Text(
                context.l10n.autoServicesBannerDesc,
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  color: scheme.onInverseSurface.withValues(alpha: 0.8),
                ),
              ),
              const SizedBox(height: AppSpacing.xs),
              Text(
                context.l10n.autoServicesBannerSoon,
                style: Theme.of(context).textTheme.labelSmall?.copyWith(
                  color: scheme.onInverseSurface.withValues(alpha: 0.55),
                ),
              ),
              const SizedBox(height: AppSpacing.sm),
              Align(
                alignment: Alignment.centerLeft,
                child: FilledButton(
                  onPressed: () =>
                      const BusinessApplicationRoute().push<void>(context),
                  child: Text(context.l10n.autoServicesCreatePage),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: AppSpacing.md),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: [
              for (final (label, active) in tabs)
                Padding(
                  padding: const EdgeInsets.only(right: AppSpacing.md),
                  child: Column(
                    children: [
                      Text(
                        label,
                        style: TextStyle(
                          fontWeight: active
                              ? FontWeight.bold
                              : FontWeight.normal,
                          color: active
                              ? scheme.primary
                              : scheme.onSurfaceVariant,
                        ),
                      ),
                      if (!active)
                        Text(
                          context.l10n.autoServicesComingSoon,
                          style: Theme.of(context).textTheme.labelSmall
                              ?.copyWith(
                                color: scheme.onSurfaceVariant.withValues(
                                  alpha: 0.6,
                                ),
                              ),
                        ),
                      if (active)
                        Container(
                          margin: const EdgeInsets.only(top: 4),
                          height: 2,
                          width: 24,
                          color: scheme.primary,
                        ),
                    ],
                  ),
                ),
            ],
          ),
        ),
      ],
    );
  }
}

/// Mirrors [DealerGridCard]'s shape (tinted header + overlapping logo +
/// two text lines + footer bar) so the grid doesn't visibly reflow once
/// real cards replace the shimmer.
class _DealerCardSkeleton extends StatelessWidget {
  const _DealerCardSkeleton();

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(AppRadii.lg),
        border: Border.all(
          color: Theme.of(
            context,
          ).colorScheme.outlineVariant.withValues(alpha: 0.5),
        ),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const ShimmerBox(height: 108, borderRadius: 0),
          Padding(
            padding: const EdgeInsets.fromLTRB(
              AppSpacing.sm,
              AppSpacing.md,
              AppSpacing.sm,
              AppSpacing.sm,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: const [
                ShimmerBox(height: 14, width: 100),
                SizedBox(height: AppSpacing.xs),
                ShimmerBox(height: 11, width: 70),
                SizedBox(height: AppSpacing.xs),
                ShimmerBox(height: 11),
                SizedBox(height: AppSpacing.sm),
                ShimmerBox(height: 20),
              ],
            ),
          ),
        ],
      ),
    ),
  );
}

class _DealerDirectorySkeleton extends StatelessWidget {
  const _DealerDirectorySkeleton();

  static const _cards = 6;

  @override
  Widget build(BuildContext context) => GridView.builder(
    padding: const EdgeInsets.all(AppSpacing.md),
    gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
      crossAxisCount: 2,
      mainAxisSpacing: AppSpacing.sm,
      crossAxisSpacing: AppSpacing.sm,
      childAspectRatio: 0.62,
    ),
    itemCount: _cards,
    itemBuilder: (context, index) => const _DealerCardSkeleton(),
  );
}
