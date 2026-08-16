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
                    if (session.status == SessionStatus.authenticated)
                      GridView.count(
                        crossAxisCount: 2,
                        shrinkWrap: true,
                        physics: const NeverScrollableScrollPhysics(),
                        mainAxisSpacing: AppSpacing.sm,
                        crossAxisSpacing: AppSpacing.sm,
                        childAspectRatio: 1.3,
                        children: [
                          _QuickActionTile(
                            icon: Icons.directions_car_outlined,
                            label: context.l10n.managedListingsTitle,
                            onTap: () => const ManagedListingsRoute()
                                .push<void>(context),
                          ),
                          _QuickActionTile(
                            icon: Icons.chat_bubble_outline,
                            label: context.l10n.inquiriesTitle,
                            onTap: () =>
                                const InquiriesRoute().push<void>(context),
                          ),
                          _QuickActionTile(
                            icon: Icons.person_outline,
                            label: context.l10n.profileTitle,
                            onTap: () =>
                                const ProfileRoute().push<void>(context),
                          ),
                          _PushPermissionTile(
                            coordinator: ref.read(
                              pushLifecycleCoordinatorProvider,
                            ),
                          ),
                        ],
                      )
                    else if (session.status == SessionStatus.restoring)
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
    // A numeric count badge next to the bell looked cluttered, so any
    // unread state — counted or not — renders as a plain dot for now.
    final bell = switch (badge.mode) {
      NotificationsBadgeMode.none => icon,
      NotificationsBadgeMode.dot || NotificationsBadgeMode.count => Badge(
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

/// Folds into the same grid as the other quick-action tiles — the shape
/// (icon + short label) stays identical across all three permission states,
/// only the icon/label/tap target change.
class _PushPermissionTile extends ConsumerWidget {
  const _PushPermissionTile({required this.coordinator});

  final PushLifecycleCoordinator coordinator;

  @override
  Widget build(BuildContext context, WidgetRef ref) =>
      ValueListenableBuilder<PushPermission?>(
        valueListenable: coordinator.status,
        builder: (context, permission, _) => switch (permission) {
          PushPermission.authorized || PushPermission.provisional =>
            _QuickActionTile(
              icon: Icons.notifications_active_outlined,
              label: context.l10n.notificationsEnabled,
              onTap: null,
            ),
          PushPermission.denied => _QuickActionTile(
            icon: Icons.notifications_off_outlined,
            label: context.l10n.notificationsOpenSettings,
            onTap: () => ref.read(appSettingsLauncherProvider).open(),
          ),
          PushPermission.notDetermined || null => _QuickActionTile(
            icon: Icons.notifications_outlined,
            label: context.l10n.notificationsEnable,
            onTap: coordinator.enable,
          ),
        },
      );
}

class _QuickActionTile extends StatelessWidget {
  const _QuickActionTile({
    required this.icon,
    required this.label,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) => Card(
    clipBehavior: Clip.antiAlias,
    child: InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.sm,
          vertical: AppSpacing.sm,
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          mainAxisSize: MainAxisSize.min,
          children: [
            CircleAvatar(
              backgroundColor: Theme.of(
                context,
              ).colorScheme.primary.withValues(alpha: 0.12),
              foregroundColor: Theme.of(context).colorScheme.primary,
              child: Icon(icon),
            ),
            const SizedBox(height: AppSpacing.xs),
            Text(
              label,
              textAlign: TextAlign.center,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.bodyMedium,
            ),
          ],
        ),
      ),
    ),
  );
}
