import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/notifications/data/notification_preferences_repository_impl.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/notification_preferences_repository.dart';

void main() {
  late List<RequestOptions> requests;
  late Object? Function(RequestOptions) answer;

  NotificationPreferencesRepositoryImpl repository() {
    final dio = Dio(BaseOptions(baseUrl: 'https://api.test'))
      ..interceptors.add(
        InterceptorsWrapper(
          onRequest: (options, handler) {
            requests.add(options);
            final body = answer(options);
            if (body is DioException) return handler.reject(body);
            handler.resolve(Response(requestOptions: options, statusCode: 200, data: body));
          },
        ),
      );
    return NotificationPreferencesRepositoryImpl(
      MobileNotificationsApi(dio),
      const FailureMapper(),
    );
  }

  setUp(() => requests = []);

  test('list keeps the weekly report and skips categories this app does not know', () async {
    answer = (_) => [
      {'category': 'WEEKLY_REPORT', 'enabled': false},
    ];

    final result = await repository().list();

    final prefs = (result as Success<List<NotificationPreference>>).value;
    expect(prefs.single.category, NotificationPreferenceCategory.weeklyReport);
    expect(prefs.single.enabled, isFalse);
  });

  test('set sends the backend code and the new value', () async {
    answer = (_) => {'category': 'WEEKLY_REPORT', 'enabled': true};

    final result = await repository().set(
      NotificationPreferenceCategory.weeklyReport,
      enabled: true,
    );

    expect(result, isA<Success<NotificationPreference>>());
    expect(requests.single.method, 'PUT');
    expect(requests.single.path, endsWith('/preferences/WEEKLY_REPORT'));
    expect(requests.single.data.toString(), contains('enabled'));
  });

  test('a refused set is a typed failure, not an exception', () async {
    answer = (options) => DioException(
      requestOptions: options,
      response: Response(
        requestOptions: options,
        statusCode: 400,
        data: {'code': 'notification.preference_not_configurable'},
      ),
      type: DioExceptionType.badResponse,
    );

    final result = await repository().set(
      NotificationPreferenceCategory.weeklyReport,
      enabled: false,
    );

    expect(result, isA<Failure<NotificationPreference>>());
  });
}
