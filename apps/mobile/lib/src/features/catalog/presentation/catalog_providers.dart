import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/network/network_providers.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/data/catalog_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/catalog/data/catalog_repository_impl.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_config.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_providers.dart'
    show mobileListingsApiProvider;

final catalogApiProvider = Provider<MobileCatalogControllerApi>((ref) {
  return MobileCatalogControllerApi(ref.watch(dioProvider));
});

final catalogRemoteDataSourceProvider = Provider<CatalogRemoteDataSource>((
  ref,
) {
  return ApiCatalogRemoteDataSource(
    ref.watch(catalogApiProvider),
    // Reports post to MobileListingController, not the catalog browsing API —
    // reuse the client the listings feature already provides.
    ref.watch(mobileListingsApiProvider),
  );
});

final catalogRepositoryProvider = Provider<CatalogRepository>((ref) {
  return CatalogRepositoryImpl(
    ref.watch(catalogRemoteDataSourceProvider),
    const FailureMapper(),
  );
});

/// Runtime catalog flags from `GET /api/mobile/v1/catalog/config`.
final catalogConfigProvider = FutureProvider<CatalogConfig>((ref) async {
  final result = await ref.watch(catalogRepositoryProvider).getConfig();
  return switch (result) {
    Success(:final value) => value,
    Failure() => const CatalogConfig.fallback(),
  };
});
