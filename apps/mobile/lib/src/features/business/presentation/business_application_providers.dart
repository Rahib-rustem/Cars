import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/legacy.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/network/network_providers.dart';
import 'package:avtoline_mobile/src/features/business/data/business_application_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/business/data/business_application_repository_impl.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application_repository.dart';
import 'package:avtoline_mobile/src/features/business/presentation/business_application_controller.dart';

final businessDealerApiProvider = Provider<MobileDealerApi>(
  (ref) => MobileDealerApi(ref.watch(dioProvider)),
);

/// A presigned-URL PUT goes straight to storage, not through the API base
/// URL or its auth interceptor — same reasoning as `salonUploadDioProvider`,
/// kept separate per-feature.
final businessUploadDioProvider = Provider<Dio>((ref) {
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

final businessApplicationRemoteDataSourceProvider =
    Provider<BusinessApplicationRemoteDataSource>(
      (ref) => ApiBusinessApplicationRemoteDataSource(
        ref.watch(businessDealerApiProvider),
      ),
    );

final businessApplicationRepositoryProvider =
    Provider<BusinessApplicationRepository>(
      (ref) => BusinessApplicationRepositoryImpl(
        ref.watch(businessApplicationRemoteDataSourceProvider),
        MobileMediaApi(ref.watch(dioProvider)),
        ref.watch(businessUploadDioProvider),
        const FailureMapper(),
      ),
    );

/// Not auto-loaded: a guest reaches this screen without a session, so the screen
/// calls `load()` itself only once authenticated (see BusinessApplicationScreen).
/// Loading here would 401 and surface a stale error banner on the guest form.
final businessApplicationControllerProvider =
    ChangeNotifierProvider.autoDispose<BusinessApplicationController>(
      (ref) => BusinessApplicationController(
        ref.watch(businessApplicationRepositoryProvider),
      ),
    );
