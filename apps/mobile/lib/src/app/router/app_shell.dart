import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';

/// The persistent bottom-tab chrome wrapping Ana səhifə/Katalog/Elan
/// yarat/Sorğular/Profil — every branch keeps its own Navigator (and thus
/// its own back stack and scroll position) alive in an [IndexedStack] while
/// switching tabs. The bar itself only shows once signed in — anonymous
/// visitors land on Home (which has its own "browse catalog"/"sign in"
/// buttons) with no tab chrome at all, rather than exposing Sorğular/Profil
/// tabs that would just bounce back to a sign-in prompt.
class AppShell extends ConsumerWidget {
  const AppShell({
    required this.navigationShell,
    required this.children,
    super.key,
  });

  final StatefulNavigationShell navigationShell;
  final List<Widget> children;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authenticated =
        ref.watch(sessionControllerProvider).status ==
        SessionStatus.authenticated;
    return Scaffold(
      body: IndexedStack(
        index: navigationShell.currentIndex,
        children: children,
      ),
      bottomNavigationBar: authenticated
          ? _NavigationBar(navigationShell: navigationShell)
          : null,
    );
  }
}

class _NavigationBar extends StatelessWidget {
  const _NavigationBar({required this.navigationShell});

  final StatefulNavigationShell navigationShell;

  @override
  Widget build(BuildContext context) => NavigationBar(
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
  );
}
