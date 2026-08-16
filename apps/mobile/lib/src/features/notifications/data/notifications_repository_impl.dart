import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/notifications/data/notifications_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/app_notification.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/notifications_page.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/notifications_repository.dart';

final class NotificationsRepositoryImpl implements NotificationsRepository {
  const NotificationsRepositoryImpl(this._remote, this._failureMapper);

  final NotificationsRemoteDataSource _remote;
  final FailureMapper _failureMapper;

  @override
  Future<Result<NotificationsPage>> getNotifications({
    int page = 0,
    int size = 20,
  }) async {
    try {
      final response = await _remote.getNotifications(page: page, size: size);
      return Success(
        NotificationsPage(
          items: response.items?.map(_map).toList() ?? const [],
          page: response.page ?? page,
          totalPages: response.totalPages ?? 0,
          totalItems: response.totalItems ?? 0,
          hasNextPage: response.hasNextPage ?? false,
        ),
      );
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<int>> getUnreadCount() async {
    try {
      return Success(await _remote.getUnreadCount());
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<void>> markRead(String id) async {
    try {
      await _remote.markRead(id);
      return const Success(null);
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<void>> markAllRead() async {
    try {
      await _remote.markAllRead();
      return const Success(null);
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  AppNotification _map(MobileNotificationResponse source) => AppNotification(
    id: source.id ?? '',
    type: source.type,
    category: source.category,
    title: source.title?.trim() ?? '',
    message: source.message,
    link: source.link,
    metadata: source.metadata ?? const {},
    read: source.read ?? false,
    createdAt: source.createdAt,
  );
}
