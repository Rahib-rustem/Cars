import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/shimmer_box.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_feedback.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/app_notification.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/notification_destination.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/notification_route_resolver.dart';
import 'package:avtoline_mobile/src/features/notifications/presentation/notifications_list_providers.dart';

class NotificationsListScreen extends ConsumerStatefulWidget {
  const NotificationsListScreen({super.key});

  @override
  ConsumerState<NotificationsListScreen> createState() =>
      _NotificationsListScreenState();
}

class _NotificationsListScreenState
    extends ConsumerState<NotificationsListScreen> {
  static const _resolver = NotificationRouteResolver();

  bool _loading = true;
  AppFailure? _failure;
  List<AppNotification> _items = const [];

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(_load);
    // Opening the list is the acknowledgement moment — same as visiting
    // Sorğular quiets the inquiries badge.
    Future<void>.microtask(
      () => ref.read(notificationsUnreadBadgeControllerProvider).acknowledge(),
    );
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _failure = null;
    });
    final result = await ref
        .read(notificationsRepositoryProvider)
        .getNotifications();
    if (!mounted) return;
    setState(() {
      _loading = false;
      switch (result) {
        case Success(value: final page):
          _items = page.items;
        case Failure(failure: final failure):
          _failure = failure;
      }
    });
  }

  Future<void> _markAllRead() async {
    final repository = ref.read(notificationsRepositoryProvider);
    final result = await repository.markAllRead();
    if (result is! Success || !mounted) return;
    setState(() => _items = _items.map(_markRead).toList());
    await ref.read(notificationsUnreadBadgeControllerProvider).refresh();
  }

  AppNotification _markRead(AppNotification n) => AppNotification(
    id: n.id,
    type: n.type,
    category: n.category,
    title: n.title,
    message: n.message,
    link: n.link,
    metadata: n.metadata,
    read: true,
    createdAt: n.createdAt,
  );

  Future<void> _onTap(AppNotification notification) async {
    if (!notification.read) {
      final repository = ref.read(notificationsRepositoryProvider);
      final result = await repository.markRead(notification.id);
      if (result is Success && mounted) {
        setState(() {
          _items = _items
              .map((n) => n.id == notification.id ? _markRead(n) : n)
              .toList();
        });
        await ref.read(notificationsUnreadBadgeControllerProvider).refresh();
      }
    }
    final destination = _resolver.resolve({
      'category': notification.category,
      'metadata': notification.metadata,
    });
    if (destination == null || !mounted) return;
    switch (destination) {
      case ListingNotificationDestination(:final listingId):
        await CatalogDetailRoute(listingId: listingId).push<void>(context);
      case InquiryNotificationDestination(:final inquiryId):
        await InquiryDetailRoute(inquiryId: inquiryId).push<void>(context);
      case ManagedListingsNotificationDestination():
        await const ManagedListingsRoute().push<void>(context);
      case ProfileNotificationDestination():
        await const ProfileRoute().push<void>(context);
      case DashboardNotificationDestination():
        await const DashboardRoute().push<void>(context);
      case TeamInvitationsNotificationDestination():
        await const TeamInvitationsRoute().push<void>(context);
    }
  }

  @override
  Widget build(BuildContext context) {
    final hasUnread = _items.any((n) => !n.read);
    return Scaffold(
      appBar: AppBar(
        title: Text(context.l10n.notificationsListTitle),
        actions: [
          if (hasUnread)
            TextButton(
              onPressed: _markAllRead,
              child: Text(context.l10n.notificationsMarkAllRead),
            ),
        ],
      ),
      body: SafeArea(child: _body()),
    );
  }

  Widget _body() {
    if (_loading) return const _NotificationsSkeleton();
    if (_failure case final failure?) {
      return CatalogMessage(
        icon: failure is NetworkFailure ? Icons.wifi_off : Icons.error_outline,
        title: failure is NetworkFailure
            ? context.l10n.catalogOfflineTitle
            : context.l10n.notificationsErrorTitle,
        actionLabel: context.l10n.catalogRetry,
        onAction: _load,
      );
    }
    if (_items.isEmpty) {
      return CatalogMessage(
        icon: Icons.notifications_none,
        title: context.l10n.notificationsEmptyTitle,
        actionLabel: context.l10n.catalogRetry,
        onAction: _load,
      );
    }
    return RefreshIndicator(
      onRefresh: _load,
      child: ListView.separated(
        padding: const EdgeInsets.symmetric(vertical: AppSpacing.sm),
        itemCount: _items.length,
        separatorBuilder: (context, index) => const Divider(height: 1),
        itemBuilder: (context, index) =>
            _NotificationTile(notification: _items[index], onTap: _onTap),
      ),
    );
  }
}

class _NotificationTile extends StatelessWidget {
  const _NotificationTile({required this.notification, required this.onTap});

  final AppNotification notification;
  final ValueChanged<AppNotification> onTap;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return ListTile(
      onTap: () => onTap(notification),
      leading: Icon(_iconFor(notification.type), color: _colorFor(context)),
      title: Text(
        notification.title,
        style: TextStyle(
          fontWeight: notification.read ? FontWeight.w400 : FontWeight.w700,
        ),
      ),
      subtitle: notification.message?.trim().isNotEmpty ?? false
          ? Text(
              notification.message!.trim(),
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
            )
          : null,
      trailing: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          if (notification.createdAt != null)
            Text(
              DateFormat.MMMd(
                context.l10n.localeName,
              ).format(notification.createdAt!),
              style: Theme.of(
                context,
              ).textTheme.labelSmall?.copyWith(color: colors.onSurfaceVariant),
            ),
          if (!notification.read) ...[
            const SizedBox(height: AppSpacing.xxs),
            Icon(Icons.circle, size: 10, color: colors.primary),
          ],
        ],
      ),
    );
  }

  IconData _iconFor(String? type) => switch (type) {
    'SUCCESS' => Icons.check_circle_outline,
    'WARNING' => Icons.warning_amber_outlined,
    'ERROR' => Icons.error_outline,
    _ => Icons.info_outline,
  };

  Color _colorFor(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return switch (notification.type) {
      'SUCCESS' => AppColors.success,
      'WARNING' => AppColors.warning,
      'ERROR' => colors.error,
      _ => colors.primary,
    };
  }
}

class _NotificationsSkeleton extends StatelessWidget {
  const _NotificationsSkeleton();

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: ListView.separated(
      padding: const EdgeInsets.all(AppSpacing.md),
      itemCount: 6,
      separatorBuilder: (context, index) =>
          const SizedBox(height: AppSpacing.md),
      itemBuilder: (context, index) => const Row(
        children: [
          ShimmerBox(width: 40, height: 40, borderRadius: 20),
          SizedBox(width: AppSpacing.sm),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                ShimmerBox(height: 16, width: 180),
                SizedBox(height: AppSpacing.xs),
                ShimmerBox(height: 14, width: 240),
              ],
            ),
          ),
        ],
      ),
    ),
  );
}
