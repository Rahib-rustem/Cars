import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/notifications/application/push_lifecycle_coordinator.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/push_permission.dart';
import 'package:avtoline_mobile/src/features/notifications/presentation/notification_providers.dart';
import 'package:avtoline_mobile/src/features/notifications/presentation/notifications_list_providers.dart';
import 'package:avtoline_mobile/src/features/notifications/presentation/notifications_unread_badge_controller.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final session = ref.watch(sessionControllerProvider);
    return Scaffold(
      appBar: AppBar(
        title: Text(context.l10n.appTitle),
        actions: [
          if (session.status == SessionStatus.authenticated) ...[
            Center(
              child: Text(
                session.user!.phone,
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ),
            const _NotificationBell(),
          ],
        ],
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(
                maxWidth: AppSizes.contentMaxWidth,
              ),
              child: Padding(
                padding: const EdgeInsets.all(AppSpacing.lg),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(
                      context.l10n.homeHeadline,
                      textAlign: TextAlign.center,
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                    const SizedBox(height: AppSpacing.sm),
                    Text(
                      context.l10n.homeDescription,
                      textAlign: TextAlign.center,
                      style: Theme.of(context).textTheme.bodyLarge,
                    ),
                    const SizedBox(height: AppSpacing.lg),
                    FilledButton(
                      onPressed: () => const CatalogRoute().go(context),
                      child: Text(context.l10n.browseListings),
                    ),
                    const SizedBox(height: AppSpacing.sm),
                    TextButton.icon(
                      onPressed: () => const LegalRoute().push<void>(context),
                      icon: const Icon(Icons.privacy_tip_outlined),
                      label: Text(context.l10n.legalTitle),
                    ),
                    const SizedBox(height: AppSpacing.sm),
                    // Reachable without being logged in — the form itself
                    // only asks for a phone number at final submit.
                    FilledButton.icon(
                      onPressed: () =>
                          const CreateListingRoute().push<void>(context),
                      icon: const Icon(Icons.add_circle_outline),
                      label: Text(context.l10n.listingCreateTitle),
                    ),
                    const SizedBox(height: AppSpacing.sm),
                    if (session.status == SessionStatus.authenticated) ...[
                      OutlinedButton.icon(
                        onPressed: () =>
                            const ManagedListingsRoute().push<void>(context),
                        icon: const Icon(Icons.directions_car_outlined),
                        label: Text(context.l10n.managedListingsTitle),
                      ),
                      const SizedBox(height: AppSpacing.sm),
                      OutlinedButton.icon(
                        onPressed: () =>
                            const InquiriesRoute().push<void>(context),
                        icon: const Icon(Icons.chat_bubble_outline),
                        label: Text(context.l10n.inquiriesTitle),
                      ),
                      const SizedBox(height: AppSpacing.sm),
                      OutlinedButton.icon(
                        onPressed: () =>
                            const ProfileRoute().push<void>(context),
                        icon: const Icon(Icons.person_outline),
                        label: Text(context.l10n.profileTitle),
                      ),
                      const SizedBox(height: AppSpacing.sm),
                      _PushPermissionStatus(
                        coordinator: ref.read(pushLifecycleCoordinatorProvider),
                      ),
                      const SizedBox(height: AppSpacing.sm),
                      OutlinedButton(
                        onPressed: () async {
                          await ref
                              .read(pushLifecycleCoordinatorProvider)
                              .revoke();
                          await session.logout();
                        },
                        child: Text(context.l10n.authLogout),
                      ),
                    ] else if (session.status == SessionStatus.restoring)
                      const Center(child: CircularProgressIndicator())
                    else
                      OutlinedButton(
                        onPressed: () => const OtpRoute().push<void>(context),
                        child: Text(context.l10n.authSignIn),
                      ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _NotificationBell extends ConsumerWidget {
  const _NotificationBell();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final badge = ref.watch(notificationsUnreadBadgeControllerProvider);
    final icon = const Icon(Icons.notifications_outlined);
    final bell = switch (badge.mode) {
      NotificationsBadgeMode.none => icon,
      NotificationsBadgeMode.dot => Badge(child: icon),
      NotificationsBadgeMode.count => Badge(
        label: Text(badge.count > 99 ? '99+' : '${badge.count}'),
        child: icon,
      ),
    };
    return IconButton(
      tooltip: context.l10n.notificationsListTitle,
      icon: bell,
      onPressed: () => const NotificationsRoute().push<void>(context),
    );
  }
}

class _PushPermissionStatus extends ConsumerWidget {
  const _PushPermissionStatus({required this.coordinator});

  final PushLifecycleCoordinator coordinator;

  @override
  Widget build(BuildContext context, WidgetRef ref) =>
      ValueListenableBuilder<PushPermission?>(
        valueListenable: coordinator.status,
        builder: (context, permission, _) => switch (permission) {
          PushPermission.authorized || PushPermission.provisional => Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                Icons.notifications_active_outlined,
                color: Theme.of(context).colorScheme.primary,
              ),
              const SizedBox(width: AppSpacing.xs),
              Text(context.l10n.notificationsEnabled),
            ],
          ),
          PushPermission.denied => Column(
            children: [
              Text(
                context.l10n.notificationsDenied,
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: AppSpacing.xs),
              OutlinedButton.icon(
                onPressed: () => ref.read(appSettingsLauncherProvider).open(),
                icon: const Icon(Icons.settings_outlined),
                label: Text(context.l10n.notificationsOpenSettings),
              ),
            ],
          ),
          PushPermission.notDetermined || null => OutlinedButton.icon(
            onPressed: () => coordinator.enable(),
            icon: const Icon(Icons.notifications_outlined),
            label: Text(context.l10n.notificationsEnable),
          ),
        },
      );
}
