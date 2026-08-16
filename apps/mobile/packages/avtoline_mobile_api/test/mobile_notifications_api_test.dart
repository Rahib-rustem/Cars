import 'package:test/test.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

/// tests for MobileNotificationsApi
void main() {
  final instance = AvtolineMobileApi().getMobileNotificationsApi();

  group(MobileNotificationsApi, () {
    //Future<MobileNotificationPageResponse> getNotifications(Pageable pageable) async
    test('test getNotifications', () async {
      // TODO
    });

    //Future<Map<String, int>> getUnreadCount() async
    test('test getUnreadCount', () async {
      // TODO
    });

    //Future markAllRead() async
    test('test markAllRead', () async {
      // TODO
    });

    //Future markNotificationRead(String id) async
    test('test markNotificationRead', () async {
      // TODO
    });
  });
}
