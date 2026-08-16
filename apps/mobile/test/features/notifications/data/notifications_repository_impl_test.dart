import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/notifications/data/notifications_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/notifications/data/notifications_repository_impl.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('NotificationsRepositoryImpl', () {
    test('maps a generated page into stable domain models', () async {
      final remote = _FakeRemote(
        page: MobileNotificationPageResponse(
          items: [
            MobileNotificationResponse(
              id: 'abc-123',
              type: 'SUCCESS',
              category: 'CAR_APPROVED',
              title: ' Elanınız təsdiqləndi ',
              message: 'BMW X5 elanınız aktivləşdi.',
              link: '/listings/42',
              metadata: {'carId': 42},
              read: false,
            ),
          ],
          page: 0,
          totalPages: 2,
          totalItems: 21,
          hasNextPage: true,
        ),
      );
      final repository = NotificationsRepositoryImpl(
        remote,
        const FailureMapper(),
      );

      final result = await repository.getNotifications();

      expect(result, isA<Success>());
      final page = (result as Success).value;
      expect(page.items.single.id, 'abc-123');
      expect(page.items.single.title, 'Elanınız təsdiqləndi');
      expect(page.items.single.metadata, {'carId': 42});
      expect(page.items.single.read, isFalse);
      expect(page.hasNextPage, isTrue);
      expect(page.totalItems, 21);
    });

    test('maps transport errors to typed failures', () async {
      final remote = _FakeRemote(
        error: DioException(
          requestOptions: RequestOptions(path: '/notifications'),
          type: DioExceptionType.connectionError,
        ),
      );
      final repository = NotificationsRepositoryImpl(
        remote,
        const FailureMapper(),
      );

      final result = await repository.getNotifications();

      expect(result, isA<Failure>());
      expect((result as Failure).failure, isA<NetworkFailure>());
    });

    test('getUnreadCount returns the remote count', () async {
      final remote = _FakeRemote(unreadCount: 5);
      final repository = NotificationsRepositoryImpl(
        remote,
        const FailureMapper(),
      );

      final result = await repository.getUnreadCount();

      expect((result as Success).value, 5);
    });

    test('markRead and markAllRead succeed', () async {
      final remote = _FakeRemote();
      final repository = NotificationsRepositoryImpl(
        remote,
        const FailureMapper(),
      );

      expect(await repository.markRead('abc-123'), isA<Success>());
      expect(await repository.markAllRead(), isA<Success>());
      expect(remote.markedRead, ['abc-123']);
      expect(remote.markedAllRead, isTrue);
    });
  });
}

final class _FakeRemote implements NotificationsRemoteDataSource {
  _FakeRemote({this.page, this.unreadCount = 0, this.error});

  final MobileNotificationPageResponse? page;
  final int unreadCount;
  final Object? error;
  final markedRead = <String>[];
  bool markedAllRead = false;

  @override
  Future<MobileNotificationPageResponse> getNotifications({
    required int page,
    required int size,
  }) async {
    if (error != null) throw error!;
    return this.page!;
  }

  @override
  Future<int> getUnreadCount() async {
    if (error != null) throw error!;
    return unreadCount;
  }

  @override
  Future<void> markRead(String id) async => markedRead.add(id);

  @override
  Future<void> markAllRead() async => markedAllRead = true;
}
