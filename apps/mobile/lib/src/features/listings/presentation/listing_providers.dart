import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/legacy.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/network/network_providers.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_catalog_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_catalog_repository_impl.dart';
import 'package:avtoline_mobile/src/features/listings/data/secure_listing_draft_store.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft_store.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_form_controller.dart';

final listingCatalogApiProvider = Provider<MobileCatalogControllerApi>(
  (ref) => MobileCatalogControllerApi(ref.watch(dioProvider)),
);

final listingCatalogRepositoryProvider = Provider<ListingCatalogRepository>(
  (ref) => ListingCatalogRepositoryImpl(
    ApiListingCatalogRemoteDataSource(ref.watch(listingCatalogApiProvider)),
    const FailureMapper(),
  ),
);

final listingDraftStoreProvider = Provider<ListingDraftStore>(
  (ref) => SecureListingDraftStore(ref.watch(secureStorageProvider)),
);

final listingFormControllerProvider = ChangeNotifierProvider.autoDispose
    .family<ListingFormController, int>((ref, ownerId) {
      return ListingFormController(
        ownerId: ownerId,
        catalog: ref.watch(listingCatalogRepositoryProvider),
        drafts: ref.watch(listingDraftStoreProvider),
      )..initialize();
    });
