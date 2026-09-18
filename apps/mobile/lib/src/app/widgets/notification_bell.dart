import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/features/notifications/presentation/notifications_list_providers.dart';
import 'package:avtoline_mobile/src/features/notifications/presentation/notifications_unread_badge_controller.dart';

/// The bell icon that opens the notifications list, with an unread dot —
/// shared across every authenticated tab's own top bar (Home, Catalog,
/// Profile) instead of being Home-only, since unread notifications aren't
/// Home-specific.
class NotificationBell extends ConsumerWidget {
  const NotificationBell({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final badge = ref.watch(notificationsUnreadBadgeControllerProvider);
    final icon = const Icon(Icons.notifications_outlined);
    // A numeric count badge next to the bell looked cluttered, so any
    // unread state — counted or not — renders as a plain dot for now.
    final bell = switch (badge.mode) {
      NotificationsBadgeMode.none => icon,
      NotificationsBadgeMode.dot ||
      NotificationsBadgeMode.count => Badge(child: icon),
    };
    return IconButton(
      tooltip: context.l10n.notificationsListTitle,
      icon: bell,
      onPressed: () => const NotificationsRoute().push<void>(context),
    );
  }
}
