import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/legacy.dart';

import 'package:avtoline_mobile/src/core/device/app_device_provider.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/network/network_providers.dart';
import 'package:avtoline_mobile/src/features/auth/data/auth_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/auth/data/auth_repository_impl.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';

final mobileAuthApiProvider = Provider<MobileAuthApi>(
  (ref) => MobileAuthApi(ref.watch(dioProvider)),
);

final sessionControllerProvider = ChangeNotifierProvider<SessionController>(
  (ref) => SessionController(ref.watch(authRepositoryProvider)),
);

final authRemoteDataSourceProvider = Provider<AuthRemoteDataSource>(
  (ref) => ApiAuthRemoteDataSource(ref.watch(mobileAuthApiProvider)),
);

final authRepositoryProvider = Provider<AuthRepository>(
  (ref) => AuthRepositoryImpl(
    ref.watch(authRemoteDataSourceProvider),
    ref.watch(appDeviceProvider),
    ref.watch(sessionStoreProvider),
    const FailureMapper(),
    ref.watch(sessionRefreshCoordinatorProvider),
    ref.watch(refreshTokenStoreProvider),
  ),
);
