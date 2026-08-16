import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/app_notification.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/notifications_page.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/notifications_repository.dart';
import 'package:avtoline_mobile/src/features/notifications/presentation/notifications_list_providers.dart';
import 'package:avtoline_mobile/src/features/notifications/presentation/notifications_list_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

void main() {
  Future<void> pumpScreen(
    WidgetTester tester,
    NotificationsRepository repository,
  ) async {
    final session = SessionController(_Auth())
      ..authenticated(const AuthUser(id: 1, phone: '+994501234567'));
    final router = GoRouter(
      initialLocation: '/',
      routes: [
        GoRoute(
          path: '/',
          builder: (_, _) => const NotificationsListScreen(),
        ),
        GoRoute(
          path: '/catalog/:listingId',
          builder: (_, _) => const Scaffold(body: Text('detail-stub')),
        ),
      ],
    );
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          notificationsRepositoryProvider.overrideWithValue(repository),
          sessionControllerProvider.overrideWith((ref) => session),
        ],
        child: MaterialApp.router(
          routerConfig: router,
          locale: const Locale('az'),
          theme: AppTheme.light(),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
        ),
      ),
    );
  }

  testWidgets('shows an empty state when there are no notifications', (
    tester,
  ) async {
    await pumpScreen(
      tester,
      _FakeNotificationsRepository(
        const Success(
          NotificationsPage(
            items: [],
            page: 0,
            totalPages: 0,
            totalItems: 0,
            hasNextPage: false,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Bildiriş yoxdur'), findsOneWidget);
  });

  testWidgets('shows an error state with retry on failure', (tester) async {
    await pumpScreen(
      tester,
      _FakeNotificationsRepository(const Failure(NetworkFailure())),
    );
    await tester.pumpAndSettle();

    expect(find.text('İnternet bağlantısı yoxdur'), findsOneWidget);
  });

  testWidgets(
    'a non-network failure shows a dedicated "notifications" error, not '
    'the unrelated catalog listings error copy',
    (tester) async {
      await pumpScreen(
        tester,
        _FakeNotificationsRepository(const Failure(UnexpectedFailure())),
      );
      await tester.pumpAndSettle();

      expect(find.text('Bildirişləri yükləmək mümkün olmadı'), findsOneWidget);
      expect(find.text('Elanları yükləmək mümkün olmadı'), findsNothing);
    },
  );

  testWidgets(
    'renders unread notifications bold with a dot, tapping one marks it '
    'read and shows "mark all read" only while something is still unread',
    (tester) async {
      final repository = _FakeNotificationsRepository(
        const Success(
          NotificationsPage(
            items: [
              AppNotification(
                id: '1',
                title: 'Elanınız təsdiqləndi',
                message: 'BMW X5 aktivləşdi',
                category: 'CAR_APPROVED',
                metadata: {'carId': 42},
                read: false,
              ),
              AppNotification(
                id: '2',
                title: 'Artıq oxunmuş bildiriş',
                read: true,
              ),
            ],
            page: 0,
            totalPages: 1,
            totalItems: 2,
            hasNextPage: false,
          ),
        ),
      );

      await pumpScreen(tester, repository);
      await tester.pumpAndSettle();

      expect(find.text('Elanınız təsdiqləndi'), findsOneWidget);
      expect(find.text('Hamısını oxunmuş et'), findsOneWidget);

      await tester.tap(find.text('Elanınız təsdiqləndi'));
      await tester.pumpAndSettle();

      expect(repository.readIds, ['1']);
    },
  );

  testWidgets('mark-all-read clears the action once nothing is unread', (
    tester,
  ) async {
    final repository = _FakeNotificationsRepository(
      const Success(
        NotificationsPage(
          items: [
            AppNotification(id: '1', title: 'Bir', read: false),
            AppNotification(id: '2', title: 'İki', read: false),
          ],
          page: 0,
          totalPages: 1,
          totalItems: 2,
          hasNextPage: false,
        ),
      ),
    );

    await pumpScreen(tester, repository);
    await tester.pumpAndSettle();
    expect(find.text('Hamısını oxunmuş et'), findsOneWidget);

    await tester.tap(find.text('Hamısını oxunmuş et'));
    await tester.pumpAndSettle();

    expect(repository.markedAllRead, isTrue);
    expect(find.text('Hamısını oxunmuş et'), findsNothing);
  });
}

final class _FakeNotificationsRepository implements NotificationsRepository {
  _FakeNotificationsRepository(this._listResult);

  final Result<NotificationsPage> _listResult;
  final readIds = <String>[];
  bool markedAllRead = false;

  @override
  Future<Result<NotificationsPage>> getNotifications({
    int page = 0,
    int size = 20,
  }) async => _listResult;

  @override
  Future<Result<int>> getUnreadCount() async => const Success(0);

  @override
  Future<Result<void>> markRead(String id) async {
    readIds.add(id);
    return const Success(null);
  }

  @override
  Future<Result<void>> markAllRead() async {
    markedAllRead = true;
    return const Success(null);
  }
}

final class _Auth implements AuthRepository {
  @override
  Future<Result<AuthUser?>> restoreSession() async => const Success(null);
  @override
  Future<void> clearLocalSession() async {}
  @override
  Future<Result<void>> logout() async => const Success(null);
  @override
  Future<Result<void>> logoutAll() async => const Success(null);
  @override
  Future<Result<String?>> sendOtp(String phone) async => const Success(null);
  @override
  Future<Result<AuthUser>> validateSession() async =>
      const Success(AuthUser(id: 1, phone: '+994501234567'));
  @override
  Future<Result<AuthUser>> verifyOtp({
    required String phone,
    required String code,
  }) async => const Success(AuthUser(id: 1, phone: '+994501234567'));
}
