import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';

const _barHeight = 56.0;
const _pokeHeight = 20.0;
const _fabSize = 48.0;
const _fabHaloWidth = 4.0;

/// Pure scroll-direction tracker — mirrors web's useHideOnScroll.ts exactly
/// (same 8px threshold): hidden once scrolled down past [threshold] since
/// the last direction change, shown again on any upward scroll past
/// threshold, or whenever within [threshold] of the top. Kept separate from
/// [AppShell]'s widget state so the direction logic itself is unit-testable
/// without pumping a widget tree.
class ScrollHideTracker {
  ScrollHideTracker({this.threshold = 8});

  final double threshold;
  double _lastY = 0;
  bool hidden = false;

  /// Feeds a new scroll offset in; returns true if [hidden] changed.
  bool update(double y) {
    final wasHidden = hidden;
    final delta = y - _lastY;
    if (y <= threshold) {
      hidden = false;
    } else if (delta.abs() > threshold) {
      hidden = delta > 0;
    }
    _lastY = y;
    return hidden != wasHidden;
  }

  /// Called on tab switches — the next branch's scrollable starts its own
  /// offset from 0, so the tracked baseline must too, or the first update
  /// after switching tabs reads as one large, spurious delta.
  void reset() {
    hidden = false;
    _lastY = 0;
  }
}

/// The persistent bottom-tab chrome wrapping Ana səhifə/Axtarış/Elan
/// yarat/Sorğular/Profil — every branch keeps its own Navigator (and thus
/// its own back stack and scroll position) alive in an [IndexedStack] while
/// switching tabs. The hamburger menu that opens MainDrawer's secondary
/// actions lives on the Home tab's own screen (CatalogScreen), not here —
/// tried as a sixth, non-branch destination in this bar, reverted
/// (istifadəçi: "menu iconu alt panelə yerləşdirmək düz gəlmədi, hələlik
/// onu yuxarıda bayaqkı yerində saxlayaq"). A hand-built bar, not Material's
/// [NavigationBar] — this mirrors the public web app's
/// BottomNav.tsx pixel-for-pixel (icon + always-visible label per tab, an
/// elevated brand-colored circle for "Yeni elan" poking above the bar
/// line), which the stock widget's pill-indicator, labels-optional M3 look
/// could not reproduce. Kataloq is no longer its own tab — Home itself now
/// renders the catalog feed directly, same as web's "Əsas" tab doubling as
/// the catalog entry point.
///
/// The bar hides on scroll-down and reappears on scroll-up (see
/// [ScrollHideTracker]) — matches web's BottomNav.tsx/useHideOnScroll
/// exactly, same 8px threshold, driven here by a [NotificationListener]
/// bubbling up from whichever branch's scrollable is active.
///
/// All five destinations are always shown, signed in or not — matching web's
/// BottomNav.tsx exactly (it never hides Mesajlar/Kabinet for an anonymous
/// visitor either). An anonymous tap into Sorğular/Profil isn't gated here;
/// each of those screens already renders its own [SignInRequiredView] when
/// unauthenticated, the same "show, then wall on entry" pattern web's
/// middleware redirect gives it. A prior version of this bar hid those two
/// tabs outright for anonymous sessions — that diverged from web's look and
/// was retired once it was confirmed both destination screens already handle
/// being opened while signed out.
class AppShell extends ConsumerStatefulWidget {
  const AppShell({
    required this.navigationShell,
    required this.children,
    super.key,
  });

  final StatefulNavigationShell navigationShell;
  final List<Widget> children;

  @override
  ConsumerState<AppShell> createState() => _AppShellState();
}

class _AppShellState extends ConsumerState<AppShell> {
  final _scrollHide = ScrollHideTracker();

  bool _onScrollNotification(ScrollNotification notification) {
    if (notification is ScrollUpdateNotification ||
        notification is OverscrollNotification) {
      if (_scrollHide.update(notification.metrics.pixels)) {
        setState(() {});
      }
    }
    return false;
  }

  void _goBranch(int branch) {
    _scrollHide.reset();
    widget.navigationShell.goBranch(
      branch,
      initialLocation: branch == widget.navigationShell.currentIndex,
    );
    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.paddingOf(context).bottom;

    // extendBody, no outer padding — every branch's own scrollable always
    // gets the *full* screen height, unconditionally. The bar (opaque,
    // white) simply floats on top of the bottom strip of that content when
    // shown, and slides away to reveal it — nothing about the content's
    // own layout ever changes, so there's no resize/reflow to animate and
    // no artificial boundary above the bar to clip against. Content's own
    // vertical overflow is governed only by the real screen edge
    // (istifadəçi: "vertical overflow screenin sonunda olmalıdır" — alt
    // panel görünürsə kartlar onun altına keçir, gizlənəndə tam ekran).
    return Scaffold(
      extendBody: true,
      body: NotificationListener<ScrollNotification>(
        onNotification: _onScrollNotification,
        child: IndexedStack(
          index: widget.navigationShell.currentIndex,
          children: widget.children,
        ),
      ),
      bottomNavigationBar: AnimatedSlide(
        duration: const Duration(milliseconds: 200),
        curve: Curves.easeOut,
        offset: _scrollHide.hidden ? const Offset(0, 1) : Offset.zero,
        child: SizedBox(
          height: _barHeight + _pokeHeight + bottomInset,
          child: Stack(
            clipBehavior: Clip.none,
            children: [
              Positioned(
                left: 0,
                right: 0,
                bottom: 0,
                child: Container(
                  height: _barHeight + bottomInset,
                  decoration: const BoxDecoration(
                    color: Colors.white,
                    border: Border(top: BorderSide(color: AppColors.border)),
                  ),
                ),
              ),
              Positioned(
                left: 0,
                right: 0,
                bottom: bottomInset,
                height: _barHeight + _pokeHeight,
                child: Row(
                  children: [
                    for (
                      var branch = 0;
                      branch < widget.children.length;
                      branch++
                    )
                      Expanded(
                        child: _tabFor(
                          context,
                          branch,
                          active: branch == widget.navigationShell.currentIndex,
                          onTap: () => _goBranch(branch),
                        ),
                      ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _tabFor(
    BuildContext context,
    int branch, {
    required bool active,
    required VoidCallback onTap,
  }) => switch (branch) {
    0 => _NavItem(
      icon: active ? Icons.home_rounded : Icons.home_outlined,
      label: context.l10n.navHome,
      active: active,
      onTap: onTap,
    ),
    1 => _NavItem(
      icon: active ? Icons.search_rounded : Icons.search_outlined,
      label: context.l10n.searchTitle,
      active: active,
      onTap: onTap,
    ),
    // Bottom-nav-only wording ("Yeni elan") — matches web's nav.bottomPost,
    // distinct from listingCreateTitle (the create-listing screen's own
    // title, "Elan yerləşdir", unrelated to this tab's label).
    2 => _CenterAction(label: context.l10n.navBottomCreate, onTap: onTap),
    3 => _NavItem(
      icon: active ? Icons.chat_bubble_rounded : Icons.chat_bubble_outline,
      label: context.l10n.inquiriesTitle,
      active: active,
      onTap: onTap,
    ),
    _ => _NavItem(
      icon: active ? Icons.person_rounded : Icons.person_outline,
      label: context.l10n.profileTitle,
      active: active,
      onTap: onTap,
    ),
  };

}

/// Icon + always-visible label, brand-colored when active — mirrors web's
/// `NavItem` (BottomNav.tsx): `text-primary-600 font-semibold` vs
/// `text-gray-500 font-medium`, 21px icon / 11px label there too.
class _NavItem extends StatelessWidget {
  const _NavItem({
    required this.icon,
    required this.label,
    required this.active,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final bool active;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final color = active ? AppColors.brand : AppColors.mutedInk;
    return Semantics(
      button: true,
      selected: active,
      label: label,
      excludeSemantics: true,
      child: InkResponse(
        onTap: onTap,
        containedInkWell: true,
        child: Align(
          alignment: Alignment.bottomCenter,
          child: Padding(
            padding: const EdgeInsets.only(bottom: AppSpacing.xs),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(icon, size: 21, color: color),
                const SizedBox(height: 2),
                Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 11,
                    height: 1,
                    color: color,
                    fontWeight: active ? FontWeight.w700 : FontWeight.w500,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// "Yeni elan" — an elevated, brand-colored circle poking above the bar
/// line, matching web's center CTA (`-mt-5 h-12 w-12 rounded-full
/// bg-primary-600 shadow-lg`) instead of sitting flush with the other tabs
/// like a plain destination.
class _CenterAction extends StatelessWidget {
  const _CenterAction({required this.label, required this.onTap});

  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Semantics(
    button: true,
    label: label,
    excludeSemantics: true,
    child: InkResponse(
      onTap: onTap,
      containedInkWell: true,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // A thin white halo around the circle itself (istifadəçi: "plus
          // iconun alt paneldən yuxarıya çıxan hissəsinə ağ boşluq əlavə
          // et, dairə ətrafına") — the glyph inside stays its original size.
          // Only the poke above the bar (over the grey scaffold background)
          // reads as a visible ring; the lower half blends into the bar's
          // own white since both are the same color.
          Container(
            width: _fabSize + _fabHaloWidth * 2,
            height: _fabSize + _fabHaloWidth * 2,
            alignment: Alignment.center,
            decoration: const BoxDecoration(
              shape: BoxShape.circle,
              color: Colors.white,
            ),
            child: Container(
              width: _fabSize,
              height: _fabSize,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                gradient: const LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [AppColors.brand, AppColors.brandDark],
                ),
                boxShadow: AppShadows.card,
              ),
              child: const Icon(Icons.add_rounded, color: Colors.white, size: 26),
            ),
          ),
          const SizedBox(height: 2),
          Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              fontSize: 11,
              height: 1,
              color: AppColors.brand,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    ),
  );
}
