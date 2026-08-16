import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/legacy.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/network/network_providers.dart';
import 'package:avtoline_mobile/src/features/salon/data/salon_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/salon/data/salon_repository_impl.dart';
import 'package:avtoline_mobile/src/features/salon/domain/salon_repository.dart';
import 'package:avtoline_mobile/src/features/salon/presentation/salon_controller.dart';

final salonApiProvider = Provider<MobileDealerSalonApi>(
  (ref) => MobileDealerSalonApi(ref.watch(dioProvider)),
);

/// A presigned-URL PUT goes straight to storage, not through the API base
/// URL or its auth interceptor — same reasoning as
/// `businessUploadDioProvider`, kept separate per-feature.
final salonUploadDioProvider = Provider<Dio>((ref) {
  final dio = Dio(
    BaseOptions(
      connectTimeout: const Duration(seconds: 20),
      sendTimeout: const Duration(minutes: 2),
      receiveTimeout: const Duration(seconds: 30),
    ),
  );
  ref.onDispose(() => dio.close(force: true));
  return dio;
});

final salonRemoteDataSourceProvider = Provider<SalonRemoteDataSource>(
  (ref) => ApiSalonRemoteDataSource(ref.watch(salonApiProvider)),
);

final salonRepositoryProvider = Provider<SalonRepository>(
  (ref) => SalonRepositoryImpl(
    ref.watch(salonRemoteDataSourceProvider),
    MobileMediaApi(ref.watch(dioProvider)),
    ref.watch(salonUploadDioProvider),
    const FailureMapper(),
  ),
);

final salonControllerProvider =
    ChangeNotifierProvider.autoDispose<SalonController>(
      (ref) => SalonController(ref.watch(salonRepositoryProvider))..load(),
    );
