import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/errors/failure_mapper.dart';
import '../../../core/network/network_providers.dart';
import '../data/app_config_remote_data_source.dart';
import '../data/app_config_repository_impl.dart';
import '../domain/app_config_repository.dart';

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
