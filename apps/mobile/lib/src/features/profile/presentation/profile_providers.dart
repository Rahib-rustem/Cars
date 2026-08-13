import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/legacy.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/network/network_providers.dart';
import 'package:avtoline_mobile/src/features/profile/data/profile_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/profile/data/profile_repository_impl.dart';
import 'package:avtoline_mobile/src/features/profile/domain/profile_repository.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/profile_controller.dart';

final profileApiProvider = Provider<MobileAccountApi>(
  (ref) => MobileAccountApi(ref.watch(dioProvider)),
);

final profileRemoteDataSourceProvider = Provider<ProfileRemoteDataSource>(
  (ref) => ApiProfileRemoteDataSource(ref.watch(profileApiProvider)),
);

final profileRepositoryProvider = Provider<ProfileRepository>(
  (ref) => ProfileRepositoryImpl(
    ref.watch(profileRemoteDataSourceProvider),
    const FailureMapper(),
  ),
);

final profileControllerProvider =
    ChangeNotifierProvider.autoDispose<ProfileController>(
      (ref) => ProfileController(ref.watch(profileRepositoryProvider))..load(),
    );
