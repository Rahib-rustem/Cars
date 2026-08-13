import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/network/network_providers.dart';
import 'package:avtoline_mobile/src/features/inquiries/data/inquiries_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/inquiries/data/inquiries_repository_impl.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiries_repository.dart';

final inquiriesApiProvider = Provider<MobileInquiryControllerApi>(
  (ref) => MobileInquiryControllerApi(ref.watch(dioProvider)),
);

final inquiriesRemoteDataSourceProvider = Provider<InquiriesRemoteDataSource>(
  (ref) => ApiInquiriesRemoteDataSource(ref.watch(inquiriesApiProvider)),
);

final inquiriesRepositoryProvider = Provider<InquiriesRepository>(
  (ref) => InquiriesRepositoryImpl(
    ref.watch(inquiriesRemoteDataSourceProvider),
    const FailureMapper(),
  ),
);
