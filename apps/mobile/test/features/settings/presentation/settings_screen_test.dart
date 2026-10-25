import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:package_info_plus/package_info_plus.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/core/settings/app_settings_store.dart';
import 'package:avtoline_mobile/src/core/settings/settings_providers.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/notifications/application/push_lifecycle_coordinator.dart';
import 'package:avtoline_mobile/src/features/notifications/data/app_settings_launcher.dart';
import 'package:avtoline_mobile/src/features/notifications/data/push_messaging_gateway.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/push_device_repository.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/push_permission.dart';
import 'package:avtoline_mobile/src/features/notifications/presentation/notification_providers.dart';
import 'package:avtoline_mobile/src/features/settings/presentation/settings_screen.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  PackageInfo.setMockInitialValues(
    appName: 'Avtoline',
    packageName: 'az.avtoline.app',
    version: '1.2.3',
    buildNumber: '45',
    buildSignature: '',
  );

  late SessionController session;
  late _Auth auth;
  late PushLifecycleCoordinator coordinator;
  late _Devices devices;
  late _SettingsLauncher settingsLauncher;
  late _FakeAppSettingsStore store;

  setUp(() {
    auth = _Auth();
    session = SessionController(auth)
      ..authenticated(const AuthUser(id: 1, phone: '+994501234567'));
    devices = _Devices();
    settingsLauncher = _SettingsLauncher();
    store = _FakeAppSettingsStore();
    coordinator = PushLifecycleCoordinator(
      session: session,
      messaging: _Messaging(),
      devices: devices,
      locale: () => 'az',
    );
  });

  Widget app() => ProviderScope(
    overrides: [
      pushLifecycleCoordinatorProvider.overrideWith((ref) => coordinator),
      sessionControllerProvider.overrideWith((ref) => session),
      appSettingsLauncherProvider.overrideWith((ref) => settingsLauncher),
      appSettingsStoreProvider.overrideWithValue(store),
    ],
    child: MaterialApp(
      locale: const Locale('az'),
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      supportedLocales: AppLocalizations.supportedLocales,
      home: const SettingsScreen(),
    ),
  );

  Future<void> pumpApp(WidgetTester tester) async {
    await tester.binding.setSurfaceSize(const Size(400, 1600));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await tester.pumpWidget(app());
    await tester.pumpAndSettle();
  }

  group('language', () {
    testWidgets(
      'shows all three languages in their own native name, and selecting '
      'one persists it and updates the selection',
      (tester) async {
        await pumpApp(tester);

        expect(find.text('Azərbaycanca'), findsOneWidget);
        expect(find.text('English'), findsOneWidget);
        expect(find.text('Русский'), findsOneWidget);

        await tester.tap(find.text('English'));
        await tester.pumpAndSettle();

        expect(store.locale, 'en');
        final tile = tester.widget<RadioListTile<String>>(
          find.widgetWithText(RadioListTile<String>, 'English'),
        );
        expect(tile.value, 'en');
      },
    );
  });

  group('theme', () {
    testWidgets('selecting a theme persists it', (tester) async {
      await pumpApp(tester);

      expect(find.text('Sistem'), findsOneWidget);
      expect(find.text('İşıqlı'), findsOneWidget);
      expect(find.text('Qaranlıq'), findsOneWidget);

      await tester.tap(find.text('Qaranlıq'));
      await tester.pumpAndSettle();

      expect(store.themeMode, 'dark');
    });
  });

  group('notifications', () {
    testWidgets(
      'not-determined shows an enable action that requests permission',
      (tester) async {
        coordinator.status.value = PushPermission.notDetermined;
        await pumpApp(tester);

        expect(find.text('Bildirişləri aktiv et'), findsOneWidget);
        expect(find.text('Bildirişlər aktivdir'), findsNothing);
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

    testWidgets('denied shows a hint and opens settings on tap', (
      tester,
    ) async {
      coordinator.status.value = PushPermission.denied;
      await pumpApp(tester);

      expect(
        find.text('Bildirişlər sistem tənzimləmələrində bloklanıb.'),
        findsOneWidget,
      );
      await tester.tap(find.text('Tənzimləmələri aç'));
      await tester.pumpAndSettle();

      expect(settingsLauncher.opened, 1);
      expect(devices.registrations, isEmpty);
    });
  });

  group('security — sign out of all devices (same as the web profile)', () {
    Future<void> tapAndConfirm(WidgetTester tester) async {
      await tester.tap(find.byKey(const Key('settings-logout-all')));
      await tester.pumpAndSettle();
      expect(find.text('Bütün cihazlardan çıxılsın?'), findsOneWidget);
      await tester.tap(find.byKey(const Key('settings-logout-all-confirm')));
      await tester.pumpAndSettle();
    }

    testWidgets('asks first, then signs this phone out too', (tester) async {
      await pumpApp(tester);
      expect(find.text('Təhlükəsizlik'), findsOneWidget);

      await tapAndConfirm(tester);

      expect(auth.logoutAllCalls, 1);
      expect(session.status, SessionStatus.anonymous);
      expect(find.text('Bütün cihazlardan çıxış edildi'), findsOneWidget);
    });

    testWidgets('cancelling signs out nowhere', (tester) async {
      await pumpApp(tester);
      await tester.tap(find.byKey(const Key('settings-logout-all')));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Bağla'));
      await tester.pumpAndSettle();

      expect(auth.logoutAllCalls, 0);
      expect(session.status, SessionStatus.authenticated);
    });

    testWidgets('offline: says no device was signed out and stays signed in', (
      tester,
    ) async {
      auth.logoutAllResult = const Failure(NetworkFailure());
      await pumpApp(tester);

      await tapAndConfirm(tester);

      expect(session.status, SessionStatus.authenticated);
      expect(
        find.text(
          'Şəbəkə yoxdur — heç bir cihazdan çıxış edilmədi. Bağlantını yoxlayıb yenidən cəhd edin.',
        ),
        findsOneWidget,
      );
    });

    testWidgets('a server error keeps its code on screen', (tester) async {
      auth.logoutAllResult = const Failure(
        ServerFailure(code: 'common.service_unavailable', statusCode: 503),
      );
      await pumpApp(tester);

      await tapAndConfirm(tester);

      expect(session.status, SessionStatus.authenticated);
      expect(
        find.textContaining('common.service_unavailable'),
        findsOneWidget,
      );
    });

    testWidgets('a guest sees no security section', (tester) async {
      await session.logout();
      await pumpApp(tester);

      expect(find.text('Təhlükəsizlik'), findsNothing);
      expect(find.byKey(const Key('settings-logout-all')), findsNothing);
    });
  });

  testWidgets('shows the app version and build number', (tester) async {
    await pumpApp(tester);

    expect(find.text('Versiya 1.2.3 (45)'), findsOneWidget);
  });
}

final class _FakeAppSettingsStore implements AppSettingsStore {
  String? locale;
  String? themeMode;

  @override
  Future<String?> readLocale() async => locale;

  @override
  Future<void> writeLocale(String? languageCode) async => locale = languageCode;

  @override
  Future<String?> readThemeMode() async => themeMode;

  @override
  Future<void> writeThemeMode(String mode) async => themeMode = mode;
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

final class _SettingsLauncher implements AppSettingsLauncher {
  int opened = 0;

  @override
  Future<bool> open() async {
    opened++;
    return true;
  }
}

final class _Auth implements AuthRepository {
  @override
  Future<Result<AuthUser?>> restoreSession() async => const Success(null);
  @override
  Future<void> clearLocalSession() async {}
  @override
  Future<Result<void>> logout() async => const Success(null);
  int logoutAllCalls = 0;
  Result<void> logoutAllResult = const Success(null);
  @override
  Future<Result<void>> logoutAll() async {
    logoutAllCalls++;
    return logoutAllResult;
  }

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
