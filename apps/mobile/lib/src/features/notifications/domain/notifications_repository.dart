import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/notifications_page.dart';

abstract interface class NotificationsRepository {
  Future<Result<NotificationsPage>> getNotifications({
    int page = 0,
    int size = 20,
  });

  Future<Result<int>> getUnreadCount();

  Future<Result<void>> markRead(String id);

  Future<Result<void>> markAllRead();
}
