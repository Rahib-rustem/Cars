import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

abstract interface class NotificationsRemoteDataSource {
  Future<MobileNotificationPageResponse> getNotifications({
    required int page,
    required int size,
  });

  Future<int> getUnreadCount();

  Future<void> markRead(String id);

  Future<void> markAllRead();
}

final class ApiNotificationsRemoteDataSource
    implements NotificationsRemoteDataSource {
  const ApiNotificationsRemoteDataSource(this._api);

  final MobileNotificationsApi _api;

  @override
  Future<MobileNotificationPageResponse> getNotifications({
    required int page,
    required int size,
  }) async {
    final response = await _api.getNotifications(
      pageable: Pageable(page: page, size: size),
    );
    final data = response.data;
    if (data == null) {
      throw const FormatException('Empty notifications response');
    }
    return data;
  }

  @override
  Future<int> getUnreadCount() async =>
      (await _api.getUnreadCount()).data?['count'] ?? 0;

  @override
  Future<void> markRead(String id) => _api.markNotificationRead(id: id);

  @override
  Future<void> markAllRead() => _api.markAllRead();
}
