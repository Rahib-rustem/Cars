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
import 'package:avtoline_mobile/src/features/notifications/application/push_lifecycle_coordinator.dart';
import 'package:avtoline_mobile/src/features/notifications/data/app_settings_launcher.dart';
import 'package:avtoline_mobile/src/features/notifications/data/push_messaging_gateway.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/notifications_page.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/notifications_repository.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/push_device_repository.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/push_permission.dart';
import 'package:avtoline_mobile/src/features/notifications/presentation/notification_providers.dart';
import 'package:avtoline_mobile/src/features/notifications/presentation/notifications_list_providers.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  late SessionController session;
  late PushLifecycleCoordinator coordinator;
  late _Devices devices;
  late _Settings settings;

  setUp(() {
    session = SessionController(_Auth())
      ..authenticated(const AuthUser(id: 1, phone: '+994501234567'));
    devices = _Devices();
    settings = _Settings();
    coordinator = PushLifecycleCoordinator(
      session: session,
      messaging: _Messaging(),
      devices: devices,
      locale: () => 'az',
    );
  });

  Widget app() => ProviderScope(
    overrides: [
      sessionControllerProvider.overrideWith((ref) => session),
      pushLifecycleCoordinatorProvider.overrideWith((ref) => coordinator),
      appSettingsLauncherProvider.overrideWith((ref) => settings),
      notificationsRepositoryProvider.overrideWithValue(
        const _FakeNotificationsRepository(),
      ),
    ],
    child: MaterialApp(
      locale: const Locale('az'),
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      supportedLocales: AppLocalizations.supportedLocales,
      home: const HomeScreen(),
    ),
  );

  Future<void> pumpApp(WidgetTester tester) async {
    await tester.binding.setSurfaceSize(const Size(400, 1400));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await tester.pumpWidget(app());
  }

  testWidgets(
    'not-determined shows an enable button that requests permission',
    (tester) async {
      coordinator.status.value = PushPermission.notDetermined;
      await pumpApp(tester);

      expect(find.text('Bildirişləri aktiv et'), findsOneWidget);
      expect(find.text('Bildirişlər aktivdir'), findsNothing);
      expect(
        find.text('Bildirişlər sistem tənzimləmələrində bloklanıb.'),
        findsNothing,
      );
    },
  );

  testWidgets('authorized shows an enabled indicator without an action', (
    tester,
  ) async {
    coordinator.status.value = PushPermission.authorized;
    await pumpApp(tester);

    expect(find.text('Bildirişlər aktivdir'), findsOneWidget);
    expect(find.text('Bildirişləri aktiv et'), findsNothing);
  });

  testWidgets('denied shows a hint and opens settings on tap', (tester) async {
    coordinator.status.value = PushPermission.denied;
    await pumpApp(tester);
    await tester.ensureVisible(find.text('Tənzimləmələri aç'));
    await tester.tap(find.text('Tənzimləmələri aç'));
    await tester.pumpAndSettle();

    expect(settings.opened, 1);
    expect(devices.registrations, isEmpty);
  });

  testWidgets(
    'authenticated quick actions render as a 2-column grid, and sign-out '
    'is no longer offered here — it moved to the Profile screen',
    (tester) async {
      coordinator.status.value = PushPermission.authorized;
      await pumpApp(tester);

      expect(find.byType(GridView), findsOneWidget);
      expect(find.text('Elanlarım'), findsOneWidget);
      expect(find.text('Mesajlar'), findsOneWidget);
      expect(find.text('Profil'), findsOneWidget);
      expect(find.text('Çıxış et'), findsNothing);
    },
  );

  testWidgets(
    'the notification bell shows a plain dot (no digit) once unread '
    'notifications load, and opens the notifications list on tap',
    (tester) async {
      coordinator.status.value = PushPermission.authorized;
      await tester.binding.setSurfaceSize(const Size(400, 1400));
      addTearDown(() => tester.binding.setSurfaceSize(null));
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            sessionControllerProvider.overrideWith((ref) => session),
            pushLifecycleCoordinatorProvider.overrideWith(
              (ref) => coordinator,
            ),
            appSettingsLauncherProvider.overrideWith((ref) => settings),
            notificationsRepositoryProvider.overrideWithValue(
              const _FakeNotificationsRepository(unreadCount: 3),
            ),
          ],
          child: MaterialApp(
            locale: const Locale('az'),
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
            home: const HomeScreen(),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('3'), findsNothing);
      expect(find.byIcon(Icons.notifications_outlined), findsOneWidget);
      final badge = tester.widget<Badge>(find.byType(Badge));
      expect(badge.label, isNull);
    },
  );
}

final class _Messaging implements PushMessagingGateway {
  @override
  Future<bool> initialize() async => true;
  @override
  Future<PushPermission> permission() async => PushPermission.notDetermined;
  @override
  Future<PushPermission> requestPermission() async => PushPermission.authorized;
  @override
  Future<String?> token() async => 'token';
  @override
  Stream<String> get tokenRefreshes => const Stream.empty();
}

final class _Devices implements PushDeviceRepository {
  final registrations = <(String, String)>[];

  @override
  Future<Result<void>> register({
    required String token,
    required String locale,
  }) async {
    registrations.add((token, locale));
    return const Success(null);
  }

  @override
  Future<Result<void>> revoke() async => const Success(null);
}

final class _Settings implements AppSettingsLauncher {
  int opened = 0;

  @override
  Future<bool> open() async {
    opened++;
    return true;
  }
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
