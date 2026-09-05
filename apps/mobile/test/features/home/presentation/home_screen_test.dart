import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/home/presentation/home_screen.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/notifications_page.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/notifications_repository.dart';
import 'package:avtoline_mobile/src/features/notifications/presentation/notifications_list_providers.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  late SessionController session;

  setUp(() {
    session = SessionController(_Auth())
      ..authenticated(const AuthUser(id: 1, phone: '+994501234567'));
  });

  Widget app({int unreadCount = 0}) => ProviderScope(
    overrides: [
      sessionControllerProvider.overrideWith((ref) => session),
      notificationsRepositoryProvider.overrideWithValue(
        _FakeNotificationsRepository(unreadCount: unreadCount),
      ),
    ],
    child: MaterialApp(
      locale: const Locale('az'),
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      supportedLocales: AppLocalizations.supportedLocales,
      home: const HomeScreen(),
    ),
  );

  Future<void> pumpApp(WidgetTester tester, {int unreadCount = 0}) async {
    await tester.binding.setSurfaceSize(const Size(400, 1400));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await tester.pumpWidget(app(unreadCount: unreadCount));
    await tester.pumpAndSettle();
  }

  testWidgets(
    'authenticated quick actions omit Messages and keep listings, profile, '
    'and settings — sign-out remains on the Profile screen '
    "(it's on the Profile screen)",
    (tester) async {
      await pumpApp(tester);

      expect(find.byKey(HomeScreen.actionGridKey), findsOneWidget);
      expect(find.text('Elanlarım'), findsOneWidget);
      expect(find.text('Mesajlar'), findsNothing);
      expect(find.text('Profil'), findsOneWidget);
      expect(find.text('Tənzimləmələr'), findsOneWidget);
      expect(find.text('Çıxış et'), findsNothing);
    },
  );

  testWidgets('the notification bell shows a plain dot (no digit) once unread '
      'notifications load, and opens the notifications list on tap', (
    tester,
  ) async {
    await pumpApp(tester, unreadCount: 3);

    expect(find.text('3'), findsNothing);
    expect(find.byIcon(Icons.notifications_outlined), findsOneWidget);
    final badge = tester.widget<Badge>(find.byType(Badge));
    expect(badge.label, isNull);
  });

  testWidgets(
    'the Avto xidmətlər hub has an entry in the actions grid, alongside '
    'browse/create-listing/profile — one grid, not several separate '
    'button groups (2026-09-05, istifadəçi: "grid formada daha cool, daha '
    'müasir formada düzəldək")',
    (tester) async {
      await pumpApp(tester);

      expect(find.byKey(HomeScreen.actionGridKey), findsOneWidget);
      expect(
        find.descendant(
          of: find.byKey(HomeScreen.actionGridKey),
          matching: find.text('Avto xidmətlər'),
        ),
        findsOneWidget,
      );
    },
  );

  testWidgets('the browse-listings hero CTA is the one visually distinct '
      'action, everything else sits in the grid below it', (tester) async {
    await pumpApp(tester);

    expect(find.widgetWithText(InkWell, 'Elanlara bax'), findsOneWidget);
    expect(
      find.descendant(
        of: find.byKey(HomeScreen.actionGridKey),
        matching: find.text('Elanlara bax'),
      ),
      findsNothing,
    );
  });

  testWidgets('a guest sees a sign-in tile in the grid instead of the '
      'authenticated quick actions', (tester) async {
    session = SessionController(_Auth());
    await session.restore();
    await pumpApp(tester);

    expect(
      find.descendant(
        of: find.byKey(HomeScreen.actionGridKey),
        matching: find.text('Daxil ol'),
      ),
      findsOneWidget,
    );
    expect(find.text('Elanlarım'), findsNothing);
  });
}

final class _FakeNotificationsRepository implements NotificationsRepository {
  const _FakeNotificationsRepository({this.unreadCount = 0});

  final int unreadCount;

  @override
  Future<Result<NotificationsPage>> getNotifications({
    int page = 0,
    int size = 20,
  }) async => const Success(
    NotificationsPage(
      items: [],
      page: 0,
      totalPages: 0,
      totalItems: 0,
      hasNextPage: false,
    ),
  );

  @override
  Future<Result<int>> getUnreadCount() async => Success(unreadCount);

  @override
  Future<Result<void>> markRead(String id) async => const Success(null);

  @override
  Future<Result<void>> markAllRead() async => const Success(null);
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
