import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/inquiries_providers.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/unread_badge_controller.dart';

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
class AppShell extends ConsumerStatefulWidget {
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
  static const _inquiriesBranch = 3;

  @override
  ConsumerState<AppShell> createState() => _AppShellState();
}

class _AppShellState extends ConsumerState<AppShell> {
  @override
  void didUpdateWidget(covariant AppShell oldWidget) {
    super.didUpdateWidget(oldWidget);
    _acknowledgeIfOnInquiries();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _acknowledgeIfOnInquiries();
  }

  void _acknowledgeIfOnInquiries() {
    if (widget.navigationShell.currentIndex != AppShell._inquiriesBranch) {
      return;
    }
    // Deferred: this can run during a build (didUpdateWidget/
    // didChangeDependencies), and the controller's notifyListeners must not
    // fire mid-build.
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) ref.read(unreadBadgeControllerProvider).acknowledge();
    });
  }

  @override
  Widget build(BuildContext context) {
    final authenticated =
        ref.watch(sessionControllerProvider).status ==
        SessionStatus.authenticated;
    final badge = ref.watch(unreadBadgeControllerProvider);
    _acknowledgeIfOnInquiries();
    final visibleBranches = [
      for (var branch = 0; branch < widget.children.length; branch++)
        if (authenticated || !AppShell._loginGatedBranches.contains(branch))
          branch,
    ];
    final selectedIndex = visibleBranches.indexOf(
      widget.navigationShell.currentIndex,
    );
    return Scaffold(
      body: IndexedStack(
        index: widget.navigationShell.currentIndex,
        children: widget.children,
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: selectedIndex < 0 ? 0 : selectedIndex,
        onDestinationSelected: (index) {
          final branch = visibleBranches[index];
          widget.navigationShell.goBranch(
            branch,
            initialLocation: branch == widget.navigationShell.currentIndex,
          );
        },
        // Icon-only: "Elan yerləşdir" alone was long enough to wrap onto a
        // second line and throw off the row's vertical alignment against
        // its four one-line siblings. Labels are kept on the destinations
        // themselves (below) purely for semantics/tooltip, not display.
        labelBehavior: NavigationDestinationLabelBehavior.alwaysHide,
        destinations: [
          for (final branch in visibleBranches)
            _destinationFor(context, branch, badge),
        ],
      ),
    );
  }

  NavigationDestination _destinationFor(
    BuildContext context,
    int branch,
    UnreadBadgeController badge,
  ) => switch (branch) {
    0 => NavigationDestination(
      icon: const Icon(Icons.home_outlined),
      selectedIcon: const Icon(Icons.home_rounded),
      label: context.l10n.navHome,
    ),
    1 => NavigationDestination(
      icon: const Icon(Icons.directions_car_outlined),
      selectedIcon: const Icon(Icons.directions_car_rounded),
      label: context.l10n.catalogTitle,
    ),
    2 => NavigationDestination(
      icon: const Icon(Icons.add_circle_outline),
      selectedIcon: const Icon(Icons.add_circle_rounded),
      label: context.l10n.listingCreateTitle,
    ),
    3 => NavigationDestination(
      icon: _WithUnreadBadge(mode: badge.mode, count: badge.count),
      selectedIcon: _WithUnreadBadge(
        mode: badge.mode,
        count: badge.count,
        selected: true,
      ),
      label: context.l10n.inquiriesTitle,
    ),
    _ => NavigationDestination(
      icon: const Icon(Icons.person_outline),
      selectedIcon: const Icon(Icons.person_rounded),
      label: context.l10n.profileTitle,
    ),
  };
}

class _WithUnreadBadge extends StatelessWidget {
  const _WithUnreadBadge({
    required this.mode,
    required this.count,
    this.selected = false,
  });

  final UnreadBadgeMode mode;
  final int count;
  final bool selected;

  @override
  Widget build(BuildContext context) {
    final icon = Icon(selected ? Icons.message_rounded : Icons.message_outlined);
    return switch (mode) {
      UnreadBadgeMode.none => icon,
      UnreadBadgeMode.dot => Badge(child: icon),
      UnreadBadgeMode.count => Badge(
        label: Text(count > 99 ? '99+' : '$count'),
        child: icon,
      ),
    };
  }
}
