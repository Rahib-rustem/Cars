import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';

/// The persistent bottom-tab chrome wrapping Ana səhifə/Katalog/Elan
/// yarat/Sorğular/Profil — every branch keeps its own Navigator (and thus
/// its own back stack and scroll position) alive in an [IndexedStack] while
/// switching tabs, and Profil/Sorğular are always reachable regardless of
/// session state (each screen shows its own sign-in prompt when anonymous),
/// unlike the old Home-only button stack that vanished off-screen entirely.
class AppShell extends StatelessWidget {
  const AppShell({
    required this.navigationShell,
    required this.children,
    super.key,
  });

  final StatefulNavigationShell navigationShell;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) => Scaffold(
    body: IndexedStack(index: navigationShell.currentIndex, children: children),
    bottomNavigationBar: NavigationBar(
      selectedIndex: navigationShell.currentIndex,
      onDestinationSelected: (index) => navigationShell.goBranch(
        index,
        initialLocation: index == navigationShell.currentIndex,
      ),
      // Icon-only: "Elan yerləşdir" alone was long enough to wrap onto a
      // second line and throw off the row's vertical alignment against
      // its four one-line siblings. Labels are kept on the destinations
      // themselves (below) purely for semantics/tooltip, not display.
      labelBehavior: NavigationDestinationLabelBehavior.alwaysHide,
      destinations: [
        NavigationDestination(
          icon: const Icon(Icons.home_outlined),
          selectedIcon: const Icon(Icons.home),
          label: context.l10n.navHome,
        ),
        NavigationDestination(
          icon: const Icon(Icons.directions_car_outlined),
          selectedIcon: const Icon(Icons.directions_car),
          label: context.l10n.catalogTitle,
        ),
        NavigationDestination(
          icon: const Icon(Icons.add_circle_outline),
          selectedIcon: const Icon(Icons.add_circle),
          label: context.l10n.listingCreateTitle,
        ),
        NavigationDestination(
          icon: const Icon(Icons.chat_bubble_outline),
          selectedIcon: const Icon(Icons.chat_bubble),
          label: context.l10n.inquiriesTitle,
        ),
        NavigationDestination(
          icon: const Icon(Icons.person_outline),
          selectedIcon: const Icon(Icons.person),
          label: context.l10n.profileTitle,
        ),
      ],
    ),
  );
}
