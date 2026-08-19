import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:package_info_plus/package_info_plus.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/core/settings/app_settings_store.dart';
import 'package:avtoline_mobile/src/core/settings/settings_providers.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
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
  late PushLifecycleCoordinator coordinator;
  late _Devices devices;
  late _SettingsLauncher settingsLauncher;
  late _FakeAppSettingsStore store;

  setUp(() {
    session = SessionController(_Auth())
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
