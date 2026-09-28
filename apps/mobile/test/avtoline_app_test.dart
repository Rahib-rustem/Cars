import 'package:avtoline_mobile/src/app/avtoline_app.dart';
import 'package:avtoline_mobile/src/core/config/app_environment.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/core/device/app_device.dart';
import 'package:avtoline_mobile/src/core/device/app_device_provider.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/bootstrap/domain/app_config.dart';
import 'package:avtoline_mobile/src/features/bootstrap/domain/app_config_repository.dart';
import 'package:avtoline_mobile/src/features/bootstrap/application/app_config_providers.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

void main() {
  testWidgets(
    'renders the branded shell without exposing environment details',
    (tester) async {
      tester.platformDispatcher.localesTestValue = const [Locale('az')];
      addTearDown(tester.platformDispatcher.clearLocalesTestValue);
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            appEnvironmentProvider.overrideWithValue(
              AppEnvironment.development,
            ),
            authRepositoryProvider.overrideWithValue(_AnonymousRepository()),
            appConfigRepositoryProvider.overrideWithValue(_ReadyConfig()),
            appDeviceProvider.overrideWithValue(_Device()),
          ],
          child: const AvtolineApp(),
        ),
      );
      await tester.pumpAndSettle();

      // Home shows the catalog feed directly now (istifadəçi: "home-da
      // elanlar görünsün") — no app-bar brand text on that first screen by
      // design (no wasted space), but the hamburger menu still surfaces it.
      expect(find.textContaining('localhost'), findsNothing);
      expect(find.textContaining('/api/'), findsNothing);

      await tester.tap(find.byIcon(Icons.menu));
      await tester.pumpAndSettle();
      expect(find.text('Avtoline'), findsOneWidget);
    },
  );

  testWidgets('login keeps home in navigation history', (tester) async {
    tester.platformDispatcher.localesTestValue = const [Locale('az')];
    addTearDown(tester.platformDispatcher.clearLocalesTestValue);
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          appEnvironmentProvider.overrideWithValue(AppEnvironment.production),
          authRepositoryProvider.overrideWithValue(_AnonymousRepository()),
          appConfigRepositoryProvider.overrideWithValue(_ReadyConfig()),
          appDeviceProvider.overrideWithValue(_Device()),
        ],
        child: const AvtolineApp(),
      ),
    );
    await tester.pumpAndSettle();

    // "Daxil ol" moved from Home's own grid into the hamburger menu once
    // Home became the catalog feed (istifadəçi: "ən solda menu iconu əlavə
    // et və home-da olanları ora keçir").
    await tester.tap(find.byIcon(Icons.menu));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Daxil ol'));
    await tester.pumpAndSettle();
    expect(find.byType(BackButton), findsOneWidget);

    await tester.tap(find.byType(BackButton));
    await tester.pumpAndSettle();
    // Back at Home — only Home's CatalogScreen instance shows the menu icon.
    expect(find.byIcon(Icons.menu), findsOneWidget);
  });

  for (final entry in const {
    'az': 'Elan yerləşdir',
    'ru': 'Разместить объявление',
    'en': 'Create listing',
  }.entries) {
    testWidgets('renders ${entry.key} localization with feature parity', (
      tester,
    ) async {
      tester.platformDispatcher.localesTestValue = [Locale(entry.key)];
      addTearDown(tester.platformDispatcher.clearLocalesTestValue);

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            appEnvironmentProvider.overrideWithValue(AppEnvironment.production),
            authRepositoryProvider.overrideWithValue(_AnonymousRepository()),
            appConfigRepositoryProvider.overrideWithValue(_ReadyConfig()),
            appDeviceProvider.overrideWithValue(_Device()),
          ],
          child: const AvtolineApp(),
        ),
      );
      await tester.pumpAndSettle();

      await tester.tap(find.byIcon(Icons.menu));
      await tester.pumpAndSettle();
      expect(find.text(entry.value), findsOneWidget);
    });
  }
}

final class _ReadyConfig implements AppConfigRepository {
  @override
  Future<Result<AppConfig>> fetch({
    required String platform,
    required String appVersion,
  }) async => const Success(
    AppConfig(
      platform: 'IOS',
      minimumSupportedVersion: '1.0.0',
      updateRequired: false,
      maintenance: false,
    ),
  );
}

final class _Device implements AppDeviceProvider {
  @override
  Future<AppDevice> get() async =>
      const AppDevice(id: 'test-device', platform: 'IOS', appVersion: '1.0.0');
}

final class _AnonymousRepository implements AuthRepository {
  @override
  Future<Result<AuthUser?>> restoreSession() async => const Success(null);

  @override
  Future<Result<AuthUser>> validateSession() async =>
      const Failure(UnauthorizedFailure());

  @override
  Future<Result<void>> logout() async => const Success(null);

  @override
  Future<Result<void>> logoutAll() async => const Success(null);

  @override
  Future<void> clearLocalSession() async {}

  @override
  Future<Result<String?>> sendOtp(String phone) async => const Success(null);

  @override
  Future<Result<AuthUser>> verifyOtp({
    required String phone,
    required String code,
  }) async => const Failure(UnauthorizedFailure());
}
