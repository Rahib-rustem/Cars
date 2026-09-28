import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/network/network_providers.dart';
import 'package:avtoline_mobile/src/features/search/data/search_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/search/data/search_repository_impl.dart';
import 'package:avtoline_mobile/src/features/search/domain/search_repository.dart';

final searchApiProvider = Provider<MobileSearchControllerApi>((ref) {
  return MobileSearchControllerApi(ref.watch(dioProvider));
});

final searchRemoteDataSourceProvider = Provider<SearchRemoteDataSource>((ref) {
  return ApiSearchRemoteDataSource(ref.watch(searchApiProvider));
});

final searchRepositoryProvider = Provider<SearchRepository>((ref) {
  return SearchRepositoryImpl(
    ref.watch(searchRemoteDataSourceProvider),
    const FailureMapper(),
  );
});
