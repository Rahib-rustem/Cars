import 'dart:ui';

import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/core/device/app_device_provider.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/network/network_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/notifications/application/push_lifecycle_coordinator.dart';
import 'package:avtoline_mobile/src/features/notifications/data/app_settings_launcher.dart';
import 'package:avtoline_mobile/src/features/notifications/data/push_device_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/notifications/data/push_device_repository_impl.dart';
import 'package:avtoline_mobile/src/features/notifications/data/push_messaging_gateway.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/push_device_repository.dart';

final mobileDevicesApiProvider = Provider<MobileDevicesApi>(
  (ref) => MobileDevicesApi(ref.watch(dioProvider)),
);

final pushMessagingGatewayProvider = Provider<PushMessagingGateway>(
  (_) => FirebasePushMessagingGateway(),
);

final pushDeviceRemoteDataSourceProvider = Provider<PushDeviceRemoteDataSource>(
  (ref) => ApiPushDeviceRemoteDataSource(ref.watch(mobileDevicesApiProvider)),
);

final pushDeviceRepositoryProvider = Provider<PushDeviceRepository>(
  (ref) => PushDeviceRepositoryImpl(
    ref.watch(pushDeviceRemoteDataSourceProvider),
    ref.watch(appDeviceProvider),
    const FailureMapper(),
  ),
);

final appSettingsLauncherProvider = Provider<AppSettingsLauncher>(
  (_) => const PermissionHandlerAppSettingsLauncher(),
);

final pushLifecycleCoordinatorProvider = Provider<PushLifecycleCoordinator>((
  ref,
) {
  final coordinator = PushLifecycleCoordinator(
    session: ref.watch(sessionControllerProvider),
    messaging: ref.watch(pushMessagingGatewayProvider),
    devices: ref.watch(pushDeviceRepositoryProvider),
    locale: () => PlatformDispatcher.instance.locale.languageCode,
  );
  ref.onDispose(coordinator.dispose);
  return coordinator;
});
