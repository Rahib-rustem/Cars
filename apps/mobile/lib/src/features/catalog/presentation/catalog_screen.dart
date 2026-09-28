import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/main_drawer.dart';
import 'package:avtoline_mobile/src/app/widgets/notification_bell.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_controller.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_providers.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_feedback.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_filter_sheet.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_listing_card.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_filter_chip_display.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_filter_trigger_button.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_results_header.dart';

class CatalogScreen extends ConsumerStatefulWidget {
  const CatalogScreen({this.initialFilter, this.showMenu = false, super.key});

  /// Pre-applied filter (e.g. a make/model tapped from Search) — falls back
  /// to the default empty [CatalogFilter] when null, same as before Search
  /// existed.
  final CatalogFilter? initialFilter;

  /// True only for the Home-tab instance of this screen — Home now shows
  /// the catalog feed directly instead of a separate landing page
  /// (istifadəçi: "home-da elanlar görünsün"), so the hamburger menu that
  /// used to open that landing page's secondary actions (Elan yerləşdir,
  /// Salonlar, Profil, Daxil ol...) lives here instead. A filtered instance
  /// pushed from a tapped search result doesn't get one. Tried living as
  /// its own destination in AppShell's bottom bar instead — reverted
  /// (istifadəçi: "menu iconu alt panelə yerləşdirmək düz gəlmədi, hələlik
  /// onu yuxarıda bayaqkı yerində saxlayaq").
  final bool showMenu;

  @override
  ConsumerState<CatalogScreen> createState() => _CatalogScreenState();
}

class _CatalogScreenState extends ConsumerState<CatalogScreen> {
  late final CatalogController _controller;
  final _scrollController = ScrollController();
  bool _menuOpen = false;
  // MainDrawer's restoring-session skeleton runs an indeterminate spinner —
  // building it unconditionally from the first frame (even off-screen at
  // left: -_menuWidth) keeps that animation ticking forever and hangs
  // pumpAndSettle before the menu is ever opened. Mount it lazily on first
  // open, then leave it mounted so later opens/closes still animate.
  bool _menuEverOpened = false;

  @override
  void initState() {
    super.initState();
    ref.read(catalogConfigProvider.future);
    _controller = CatalogController(
      ref.read(catalogRepositoryProvider),
      initialFilter: widget.initialFilter,
    )..addListener(_refresh);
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
    final next = await Navigator.of(context).push<CatalogFilter>(
      MaterialPageRoute(
        builder: (context) => CatalogFilterSheet(initial: _controller.filter),
      ),
    );
    if (next != null) await _controller.applyFilter(next);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      // No AppBar here — this is a root tab screen (no back button, no
      // title to show), and an empty AppBar still reserves its full
      // ~56px band of dead space above the content for nothing. The
      // hamburger menu (Home instance only) rides in the same compact row
      // instead of paying for one.
      //
      // No floating "+" button either — the bottom nav bar already has its
      // own "Elan yerləşdir" tab for this, and stacking a second fixed
      // plus icon on top of that one was pure duplication.
      // bottom: false — see home_screen.dart's build() for why: AppShell's
      // bar owns the bottom safe area now, not each tab-root screen.
      //
      // Menu is a hand-rolled overlay (not Scaffold.drawer) so the header
      // row (filter/elan sayı) stays a real Column sibling *above* it,
      // never covered when the menu opens — Scaffold's own Drawer paints
      // over the entire body, header included (istifadəçi: "alt menu
      // görünən zaman elanları səhifəsində yuxarıda olan filter və elan
      // sayıları da görünməlidir").
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            _header(),
            Expanded(
              child: Stack(
                children: [
                  _content(),
                  if (widget.showMenu && _menuEverOpened) ..._menuOverlay(),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget? _menuButton() {
    if (!widget.showMenu) return null;
    return IconButton(
      icon: const Icon(Icons.menu),
      tooltip: MaterialLocalizations.of(context).openAppDrawerTooltip,
      onPressed: () => setState(() {
        _menuEverOpened = true;
        _menuOpen = !_menuOpen;
      }),
    );
  }

  List<Widget> _menuOverlay() => [
    // Scrim — always mounted (so it can animate in/out), just invisible and
    // non-interactive while closed.
    Positioned.fill(
      child: IgnorePointer(
        ignoring: !_menuOpen,
        child: GestureDetector(
          onTap: () => setState(() => _menuOpen = false),
          child: AnimatedOpacity(
            duration: const Duration(milliseconds: 200),
            opacity: _menuOpen ? 1 : 0,
            child: Container(color: Colors.black54),
          ),
        ),
      ),
    ),
    AnimatedPositioned(
      duration: const Duration(milliseconds: 200),
      curve: Curves.easeOut,
      top: 0,
      bottom: 0,
      left: _menuOpen ? 0 : -_menuWidth,
      width: _menuWidth,
      child: MainDrawer(onClose: () => setState(() => _menuOpen = false)),
    ),
  ];

  static const _menuWidth = 320.0;

  // Hugs its own content (not the sliver's full tight width) — a filter
  // trigger doesn't need to span the whole screen width; stretched
  // full-width it read as an oversized, wasteful control for what it does.
  // No AppBar exists on this root tab screen (see build() above), so the
  // notification bell rides along in this same row instead of paying for
  // its own ~56px band.
  Widget _header() {
    final catalog = _controller.catalog;
    final showResultsHeader =
        !_controller.loading &&
        _controller.failure == null &&
        catalog != null &&
        catalog.items.isNotEmpty;
    if (showResultsHeader) {
      return CatalogResultsHeader(
        totalItems: catalog.totalItems,
        filter: _controller.filter,
        onFilterTap: _openFilters,
        showNotificationBell:
            ref.watch(sessionControllerProvider).status ==
            SessionStatus.authenticated,
        leading: _menuButton(),
      );
    }
    final authed =
        ref.watch(sessionControllerProvider).status ==
        SessionStatus.authenticated;
    final count = catalogFilterChipDisplays(
      _controller.filter,
      context.l10n,
    ).length;
    // SafeArea (see build() above) already clears the status bar/notch —
    // no extra top padding on top of that, and a thin bottom gap, so this
    // row sits as high and as compact as it can (istifadəçi: "çox
    // aşağıdırlar, maximum yuxarı qaldır", 2026-09-18).
    return Padding(
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.md,
        0,
        AppSpacing.md,
        AppSpacing.xxs,
      ),
      // Same row order as CatalogResultsHeader (leading menu, bell, then
      // filter button pinned to the right) — this bar is only what shows
      // before that header mounts (loading/failure/empty states), so a
      // different order here made the filter button visibly jump from
      // left to right the moment the first page finished loading.
      child: Row(
        children: [
          ?_menuButton(),
          const Expanded(child: SizedBox.shrink()),
          if (authed) ...[
            const NotificationBell(),
            const SizedBox(width: AppSpacing.xs),
          ],
          CatalogFilterTriggerButton(count: count, onPressed: _openFilters),
        ],
      ),
    );
  }

  Widget _content() {
    if (_controller.loading) {
      return const CatalogSkeleton();
    }
    if (_controller.failure case final failure?) {
      return CatalogMessage(
        icon: failure is NetworkFailure
            ? Icons.wifi_off
            : Icons.error_outline,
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
          if (_controller.partialFailure)
            SliverToBoxAdapter(
              child: CatalogPartialFailureBanner(onRetry: _controller.loadMore),
            ),
          SliverPadding(
            // Top trimmed to xs (was md, stacked on the header's own xs
            // bottom padding for a 24px gap before the first card) —
            // istifadəçi: "elan sayı və filter olan hissədən kartlara qədər
            // ağ boşluq var, azaldaq, kartlar daha çox görünsün".
            padding: const EdgeInsets.fromLTRB(
              AppSpacing.md,
              AppSpacing.xs,
              AppSpacing.md,
              AppSpacing.md,
            ),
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
                  itemCount: catalog.items.length,
                  gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: columns,
                    mainAxisSpacing: AppSpacing.md,
                    crossAxisSpacing: AppSpacing.md,
                    mainAxisExtent: catalogListingCardHeight(cellWidth),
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
            const SliverToBoxAdapter(child: CatalogLoadMoreSkeleton()),
        ],
      ),
    );
  }
}
