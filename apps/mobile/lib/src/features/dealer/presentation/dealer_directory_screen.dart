import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/shimmer_box.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_feedback.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/dealer_directory_controller.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/dealer_providers.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/widgets/dealer_info_card.dart';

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

class _DealerDirectoryScreenState
    extends ConsumerState<DealerDirectoryScreen> {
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
    return RefreshIndicator(
      onRefresh: _controller.load,
      child: ListView.separated(
        controller: _scrollController,
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(AppSpacing.md),
        itemCount: items.length + 1 + (_controller.loadingMore ? 1 : 0),
        separatorBuilder: (_, index) =>
            SizedBox(height: index == 0 ? AppSpacing.lg : AppSpacing.sm),
        itemBuilder: (context, index) {
          if (index == 0) return const _AutoServicesHeader();
          final itemIndex = index - 1;
          if (itemIndex >= items.length) return const _DealerRowSkeleton();
          final dealer = items[itemIndex];
          return DealerInfoCard(
            companyName: dealer.companyName,
            tagline: dealer.tagline,
            official: dealer.officialRepresentative,
            logoUrl: dealer.logoUrl,
            address: dealer.address,
            city: dealer.city,
            onTap: () => DealerDetailRoute(slug: dealer.slug).push(context),
          );
        },
      ),
    );
  }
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
                          style: Theme.of(context).textTheme.labelSmall?.copyWith(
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

class _DealerRowSkeleton extends StatelessWidget {
  const _DealerRowSkeleton();

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: Row(
      children: [
        const ShimmerBox(width: 48, height: 48, borderRadius: AppRadii.sm),
        const SizedBox(width: AppSpacing.sm),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: const [
              ShimmerBox(height: 16, width: 160),
              SizedBox(height: AppSpacing.xs),
              ShimmerBox(height: 12, width: 120),
            ],
          ),
        ),
      ],
    ),
  );
}

class _DealerDirectorySkeleton extends StatelessWidget {
  const _DealerDirectorySkeleton();

  static const _rows = 6;

  @override
  Widget build(BuildContext context) => ListView.separated(
    padding: const EdgeInsets.all(AppSpacing.md),
    itemCount: _rows,
    separatorBuilder: (_, _) => const SizedBox(height: AppSpacing.sm),
    itemBuilder: (context, index) => const _DealerRowSkeleton(),
  );
}
