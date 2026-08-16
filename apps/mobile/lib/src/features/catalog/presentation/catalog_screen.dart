import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_controller.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_providers.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_feedback.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_filter_sheet.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_listing_card.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_results_header.dart';

class CatalogScreen extends ConsumerStatefulWidget {
  const CatalogScreen({super.key});

  @override
  ConsumerState<CatalogScreen> createState() => _CatalogScreenState();
}

class _CatalogScreenState extends ConsumerState<CatalogScreen> {
  late final CatalogController _controller;
  final _scrollController = ScrollController();

  @override
  void initState() {
    super.initState();
    _controller = CatalogController(ref.read(catalogRepositoryProvider))
      ..addListener(_refresh);
    _scrollController.addListener(_maybeLoadMore);
    Future<void>.microtask(_controller.loadFirstPage);
  }

  @override
  void dispose() {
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

  // Fires while the user is still scrolling, well before the bottom is
  // reached, so the next page is already loading by the time they arrive —
  // no visible "load more" tap required.
  static const _loadMoreThreshold = 600.0;

  void _maybeLoadMore() {
    if (!_scrollController.hasClients) return;
    final position = _scrollController.position;
    if (position.pixels >= position.maxScrollExtent - _loadMoreThreshold) {
      _controller.loadMore();
    }
  }

  Future<void> _openFilters() async {
    final next = await showModalBottomSheet<CatalogFilter>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (context) => CatalogFilterSheet(initial: _controller.filter),
    );
    if (next != null) await _controller.applyFilter(next);
  }

  Future<void> _clearFilters() =>
      _controller.applyFilter(const CatalogFilter());

  // Reachable without being logged in — the form itself only asks for a
  // phone number at final submit.
  Future<void> _createListing() =>
      const CreateListingRoute().push<void>(context);

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(context.l10n.catalogTitle)),
      body: SafeArea(child: _body()),
      floatingActionButton: FloatingActionButton(
        onPressed: _createListing,
        tooltip: context.l10n.listingCreateTitle,
        child: const Icon(Icons.add),
      ),
    );
  }

  Widget _body() {
    if (_controller.loading) return const CatalogSkeleton();
    if (_controller.failure case final failure?) {
      return CatalogMessage(
        icon: failure is NetworkFailure ? Icons.wifi_off : Icons.error_outline,
        title: failure is NetworkFailure
            ? context.l10n.catalogOfflineTitle
            : context.l10n.catalogErrorTitle,
        actionLabel: context.l10n.catalogRetry,
        onAction: _controller.loadFirstPage,
      );
    }
    final catalog = _controller.catalog;
    if (catalog == null || catalog.items.isEmpty) {
      return CatalogMessage(
        icon: Icons.directions_car_outlined,
        title: context.l10n.catalogEmptyTitle,
        description: context.l10n.catalogEmptyDescription,
        actionLabel: context.l10n.catalogFilter,
        onAction: _openFilters,
      );
    }
    return RefreshIndicator(
      onRefresh: _controller.loadFirstPage,
      child: CustomScrollView(
        controller: _scrollController,
        physics: const AlwaysScrollableScrollPhysics(),
        slivers: [
          SliverToBoxAdapter(
            child: CatalogResultsHeader(
              totalItems: catalog.totalItems,
              filter: _controller.filter,
              onFilter: _openFilters,
              onClear: _clearFilters,
            ),
          ),
          if (_controller.partialFailure)
            SliverToBoxAdapter(
              child: CatalogPartialFailureBanner(onRetry: _controller.loadMore),
            ),
          SliverPadding(
            padding: const EdgeInsets.all(AppSpacing.md),
            sliver: SliverLayoutBuilder(
              builder: (context, constraints) {
                final width = constraints.crossAxisExtent;
                final columns = width >= 1000
                    ? 4
                    : width >= 700
                    ? 3
                    : 2;
                return SliverGrid.builder(
                  itemCount: catalog.items.length,
                  gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: columns,
                    mainAxisSpacing: AppSpacing.md,
                    crossAxisSpacing: AppSpacing.md,
                    mainAxisExtent: width >= 700 ? 270 : 238,
                  ),
                  itemBuilder: (context, index) => CatalogListingCard(
                    listing: catalog.items[index],
                    onTap: () => CatalogDetailRoute(
                      listingId: catalog.items[index].id,
                    ).push(context),
                  ),
                );
              },
            ),
          ),
          if (_controller.loadingMore)
            SliverToBoxAdapter(child: _loadMoreIndicator()),
        ],
      ),
    );
  }

  // A row of card-shaped placeholders, not a bare spinner — the next page
  // is already fetching by the time this appears (triggered by scroll
  // position in _maybeLoadMore, well before the user reaches the bottom),
  // so it should look like more cards are simply on the way in.
  Widget _loadMoreIndicator() {
    return const Padding(
      padding: EdgeInsets.only(
        left: AppSpacing.md,
        right: AppSpacing.md,
        bottom: AppSpacing.md,
      ),
      child: _LoadMoreSkeletonRow(),
    );
  }
}

class _LoadMoreSkeletonRow extends StatelessWidget {
  const _LoadMoreSkeletonRow();

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: LayoutBuilder(
      builder: (context, constraints) {
        final width = constraints.maxWidth;
        final columns = width >= 1000
            ? 4
            : width >= 700
            ? 3
            : 2;
        final height = width >= 700 ? 270.0 : 238.0;
        final cardWidth =
            (width - AppSpacing.md * (columns - 1)) / columns;
        return Wrap(
          spacing: AppSpacing.md,
          runSpacing: AppSpacing.md,
          children: [
            for (var i = 0; i < columns; i++)
              SizedBox(
                width: cardWidth,
                height: height,
                child: const CatalogSkeletonCard(),
              ),
          ],
        );
      },
    ),
  );
}
