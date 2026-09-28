import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';

const _barHeight = 56.0;
const _pokeHeight = 20.0;
const _fabSize = 48.0;

/// The persistent bottom-tab chrome wrapping Ana səhifə/Axtarış/Elan
/// yarat/Sorğular/Profil — every branch keeps its own Navigator (and thus
/// its own back stack and scroll position) alive in an [IndexedStack] while
/// switching tabs. A hand-built bar, not Material's [NavigationBar] — this
/// mirrors the public web app's BottomNav.tsx pixel-for-pixel (icon + always
/// -visible label per tab, an elevated brand-colored circle for "Yeni elan"
/// poking above the bar line), which the stock widget's pill-indicator,
/// labels-optional M3 look could not reproduce. Kataloq is no longer its own
/// tab; full catalog browsing is reached via Home's hero CTA instead, same as
/// web's "Əsas" tab doubling as the catalog entry point.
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
  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.paddingOf(context).bottom;

    return Scaffold(
      body: IndexedStack(
        index: widget.navigationShell.currentIndex,
        children: widget.children,
      ),
      bottomNavigationBar: SizedBox(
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
                        onTap: () => widget.navigationShell.goBranch(
                          branch,
                          initialLocation:
                              branch == widget.navigationShell.currentIndex,
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ],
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
          Container(
            width: _fabSize,
            height: _fabSize,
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
