import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/errors/failure_mapper.dart';
import '../../../core/network/network_providers.dart';
import '../data/catalog_remote_data_source.dart';
import '../data/catalog_repository_impl.dart';
import '../domain/catalog_repository.dart';

final catalogApiProvider = Provider<MobileCatalogControllerApi>((ref) {
  return MobileCatalogControllerApi(ref.watch(dioProvider));
});

final catalogRemoteDataSourceProvider = Provider<CatalogRemoteDataSource>((
  ref,
) {
  return ApiCatalogRemoteDataSource(ref.watch(catalogApiProvider));
});

final catalogRepositoryProvider = Provider<CatalogRepository>((ref) {
  return CatalogRepositoryImpl(
    ref.watch(catalogRemoteDataSourceProvider),
    const FailureMapper(),
  );
});
