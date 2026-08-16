import 'package:avtoline_mobile/src/features/notifications/domain/app_notification.dart';

final class NotificationsPage {
  const NotificationsPage({
    required this.items,
    required this.page,
    required this.totalPages,
    required this.totalItems,
    required this.hasNextPage,
  });

  final List<AppNotification> items;
  final int page;
  final int totalPages;
  final int totalItems;
  final bool hasNextPage;
}
