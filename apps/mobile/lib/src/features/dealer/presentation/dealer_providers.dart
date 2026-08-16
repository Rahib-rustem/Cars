import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/network/network_providers.dart';
import 'package:avtoline_mobile/src/features/dealer/data/dealer_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/dealer/data/dealer_repository_impl.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_repository.dart';

final dealerApiProvider = Provider<MobileDealerApi>(
  (ref) => MobileDealerApi(ref.watch(dioProvider)),
);

final dealerRemoteDataSourceProvider = Provider<DealerRemoteDataSource>(
  (ref) => ApiDealerRemoteDataSource(ref.watch(dealerApiProvider)),
);

final dealerRepositoryProvider = Provider<DealerRepository>(
  (ref) => DealerRepositoryImpl(
    ref.watch(dealerRemoteDataSourceProvider),
    const FailureMapper(),
  ),
);
