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

      expect(find.text('Avtoline'), findsOneWidget);
      expect(find.text('Avtomobil dünyası bir ünvanda'), findsOneWidget);
      expect(find.textContaining('localhost'), findsNothing);
      expect(find.textContaining('/api/'), findsNothing);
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

    await tester.tap(find.text('Daxil ol'));
    await tester.pumpAndSettle();
    expect(find.byType(BackButton), findsOneWidget);

    await tester.tap(find.byType(BackButton));
    await tester.pumpAndSettle();
    expect(find.text('Avtomobil dünyası bir ünvanda'), findsOneWidget);
  });

  for (final entry in const {
    'az': 'Elanlara bax',
    'ru': 'Смотреть объявления',
    'en': 'Browse listings',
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
