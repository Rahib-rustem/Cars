import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/sign_in_required_view.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_feedback.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_listing_card.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_list_controller.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_providers.dart';

class FavoritesListScreen extends ConsumerStatefulWidget {
  const FavoritesListScreen({super.key});

  @override
  ConsumerState<FavoritesListScreen> createState() =>
      _FavoritesListScreenState();
}

class _FavoritesListScreenState extends ConsumerState<FavoritesListScreen> {
  late final FavoritesListController _controller;
  final _scrollController = ScrollController();

  static const _loadMoreThreshold = 600.0;

  @override
  void initState() {
    super.initState();
    _controller = FavoritesListController(ref.read(favoritesRepositoryProvider))
      ..addListener(_refresh);
    _scrollController.addListener(_maybeLoadMore);
    Future<void>.microtask(_controller.load);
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

  void _maybeLoadMore() {
    if (!_scrollController.hasClients) return;
    final position = _scrollController.position;
    if (position.pixels >= position.maxScrollExtent - _loadMoreThreshold) {
      _controller.loadMore();
    }
  }

  @override
  Widget build(BuildContext context) {
    final authenticated =
        ref.watch(sessionControllerProvider).status ==
        SessionStatus.authenticated;
    return Scaffold(
      appBar: AppBar(title: Text(context.l10n.favoritesTitle)),
      body: authenticated
          ? SafeArea(child: _body())
          : SignInRequiredView(
              onSignIn: () => const OtpRoute().push<void>(context),
            ),
    );
  }

  Widget _body() {
    if (_controller.loading && _controller.page == null) {
      return const CatalogSkeleton();
    }
    if (_controller.failure case final failure? when _controller.page == null) {
      return CatalogMessage(
        icon: failure is NetworkFailure ? Icons.wifi_off : Icons.error_outline,
        title: failure is NetworkFailure
            ? context.l10n.catalogOfflineTitle
            : context.l10n.favoritesErrorTitle,
        actionLabel: context.l10n.catalogRetry,
        onAction: _controller.load,
      );
    }
    // Re-derived from the id-membership controller every build, not from a
    // locally-mutated copy — unfavoriting a card here uses the exact same
    // optimistic toggle (and rollback-on-failure) the catalog grid's heart
    // button already has, so this list just has to agree with it live.
    final favoriteIds = ref.watch(favoritesControllerProvider);
    final items =
        _controller.page?.items
            .where((item) => favoriteIds.contains(item.id))
            .toList() ??
        const [];
    if (items.isEmpty) {
      return CatalogMessage(
        icon: Icons.favorite_border,
        title: context.l10n.favoritesEmptyTitle,
        description: context.l10n.favoritesEmptyDescription,
        actionLabel: context.l10n.favoritesBrowseCatalog,
        onAction: () => const CatalogRoute().go(context),
      );
    }
    return RefreshIndicator(
      onRefresh: _controller.load,
      child: CustomScrollView(
        controller: _scrollController,
        physics: const AlwaysScrollableScrollPhysics(),
        slivers: [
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
                final cellWidth =
                    (width - AppSpacing.md * (columns - 1)) / columns;
                return SliverGrid.builder(
                  itemCount: items.length,
                  gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: columns,
                    mainAxisSpacing: AppSpacing.md,
                    crossAxisSpacing: AppSpacing.md,
                    mainAxisExtent: catalogListingCardHeight(cellWidth),
                  ),
                  itemBuilder: (context, index) => CatalogListingCard(
                    listing: items[index],
                    onTap: () => CatalogDetailRoute(
                      listingId: items[index].id,
                    ).push(context),
                  ),
                );
              },
            ),
          ),
          if (_controller.loadingMore)
            const SliverToBoxAdapter(child: CatalogLoadMoreSkeleton()),
        ],
      ),
    );
  }
}
