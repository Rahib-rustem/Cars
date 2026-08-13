import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/legacy.dart';

import 'package:avtoline_mobile/src/core/device/app_device_provider.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/network/network_providers.dart';
import 'package:avtoline_mobile/src/features/bootstrap/data/app_config_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/bootstrap/data/app_config_repository_impl.dart';
import 'package:avtoline_mobile/src/features/bootstrap/domain/app_config_repository.dart';
import 'package:avtoline_mobile/src/features/bootstrap/application/app_bootstrap_controller.dart';
import 'package:avtoline_mobile/src/features/bootstrap/presentation/app_store_launcher.dart';

final appConfigRemoteDataSourceProvider = Provider<AppConfigRemoteDataSource>((
  ref,
) {
  return GeneratedAppConfigRemoteDataSource(
    MobileBootstrapApi(ref.watch(dioProvider)),
  );
});

final appConfigRepositoryProvider = Provider<AppConfigRepository>((ref) {
  return AppConfigRepositoryImpl(
    ref.watch(appConfigRemoteDataSourceProvider),
    const FailureMapper(),
  );
});

final appBootstrapControllerProvider =
    ChangeNotifierProvider<AppBootstrapController>(
      (ref) => AppBootstrapController(
        ref.watch(appConfigRepositoryProvider),
        ref.watch(appDeviceProvider),
      ),
    );

final appStoreLauncherProvider = Provider<AppStoreLauncher>(
  (_) => const UrlAppStoreLauncher(),
);
