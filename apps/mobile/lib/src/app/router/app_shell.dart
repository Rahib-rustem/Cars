import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';

/// The persistent bottom-tab chrome wrapping Ana səhifə/Katalog/Elan
/// yarat/Sorğular/Profil — every branch keeps its own Navigator (and thus
/// its own back stack and scroll position) alive in an [IndexedStack] while
/// switching tabs.
///
/// The bar itself is always visible — hiding it entirely for anonymous
/// sessions once left logged-out users with no way back to a sign-in entry
/// point from tabs other than Home, a real navigation dead-end. But
/// Sorğular/Profil are personal, login-gated screens with nothing useful to
/// show an anonymous visitor beyond a sign-in wall — those two are simply
/// omitted from the bar (not shown-then-blocked) until signed in, while
/// Ana səhifə/Katalog/Elan yarat (all genuinely usable while anonymous)
/// stay put.
class AppShell extends ConsumerWidget {
  const AppShell({
    required this.navigationShell,
    required this.children,
    super.key,
  });

  final StatefulNavigationShell navigationShell;
  final List<Widget> children;

  /// Branch indices matching `app_router.dart`'s branch declaration order:
  /// 0 Home, 1 Catalog, 2 CreateListing, 3 Inquiries, 4 Profile.
  static const _loginGatedBranches = {3, 4};

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authenticated =
        ref.watch(sessionControllerProvider).status ==
        SessionStatus.authenticated;
    final visibleBranches = [
      for (var branch = 0; branch < children.length; branch++)
        if (authenticated || !_loginGatedBranches.contains(branch)) branch,
    ];
    // If the current branch just dropped out of the visible set (signed out
    // while on Sorğular/Profil), fall back to Home rather than crash on an
    // out-of-range selectedIndex — the branch's own content underneath
    // still renders fine either way (each shows its own sign-in prompt).
    final selectedIndex = visibleBranches.indexOf(navigationShell.currentIndex);
    return Scaffold(
      body: IndexedStack(
        index: navigationShell.currentIndex,
        children: children,
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: selectedIndex < 0 ? 0 : selectedIndex,
        onDestinationSelected: (index) {
          final branch = visibleBranches[index];
          navigationShell.goBranch(
            branch,
            initialLocation: branch == navigationShell.currentIndex,
          );
        },
        // Icon-only: "Elan yerləşdir" alone was long enough to wrap onto a
        // second line and throw off the row's vertical alignment against
        // its four one-line siblings. Labels are kept on the destinations
        // themselves (below) purely for semantics/tooltip, not display.
        labelBehavior: NavigationDestinationLabelBehavior.alwaysHide,
        destinations: [
          for (final branch in visibleBranches)
            _destinationFor(context, branch),
        ],
      ),
    );
  }

  NavigationDestination _destinationFor(BuildContext context, int branch) =>
      switch (branch) {
        0 => NavigationDestination(
          icon: const Icon(Icons.home_outlined),
          selectedIcon: const Icon(Icons.home),
          label: context.l10n.navHome,
        ),
        1 => NavigationDestination(
          icon: const Icon(Icons.directions_car_outlined),
          selectedIcon: const Icon(Icons.directions_car),
          label: context.l10n.catalogTitle,
        ),
        2 => NavigationDestination(
          icon: const Icon(Icons.add_circle_outline),
          selectedIcon: const Icon(Icons.add_circle),
          label: context.l10n.listingCreateTitle,
        ),
        3 => NavigationDestination(
          icon: const Icon(Icons.chat_bubble_outline),
          selectedIcon: const Icon(Icons.chat_bubble),
          label: context.l10n.inquiriesTitle,
        ),
        _ => NavigationDestination(
          icon: const Icon(Icons.person_outline),
          selectedIcon: const Icon(Icons.person),
          label: context.l10n.profileTitle,
        ),
      };
}
