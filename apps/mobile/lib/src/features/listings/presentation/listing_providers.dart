import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/legacy.dart';
import 'package:dio/dio.dart';
import 'package:image_picker/image_picker.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/network/network_providers.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_catalog_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_catalog_repository_impl.dart';
import 'package:avtoline_mobile/src/features/listings/data/secure_listing_draft_store.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft_store.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_form_controller.dart';
import 'package:avtoline_mobile/src/features/listings/data/api_listing_media_uploader.dart';
import 'package:avtoline_mobile/src/features/listings/data/image_picker_listing_media_picker.dart';
import 'package:avtoline_mobile/src/features/listings/data/private_listing_media_file_store.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_media_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_media_coordinator.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_repository_impl.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_repository.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_submit_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/managed_listings_controller.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_management_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_management_repository_impl.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_management_repository.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_policy_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_policy_repository_impl.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_policy_repository.dart';

typedef ListingFormScope = ({int ownerId, int? listingId});

/// Local-storage-only key used while composing a new listing before the
/// user has logged in. It never reaches the backend — auth for the actual
/// submit/media-upload calls comes from the session's bearer token, not
/// this id — so a fixed negative sentinel (backend ids are positive) is
/// safe to reuse across every anonymous authoring session on the device.
const anonymousListingOwnerId = -1;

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

final listingPolicyRepositoryProvider = Provider<ListingPolicyRepository>(
  (ref) => ListingPolicyRepositoryImpl(
    ApiListingPolicyRemoteDataSource(ref.watch(mobileListingsApiProvider)),
    const FailureMapper(),
  ),
);

final listingFormControllerProvider = ChangeNotifierProvider.autoDispose
    .family<ListingFormController, ListingFormScope>((ref, scope) {
      final anonymous = scope.ownerId == anonymousListingOwnerId;
      return ListingFormController(
        ownerId: scope.ownerId,
        catalog: ref.watch(listingCatalogRepositoryProvider),
        drafts: ref.watch(listingDraftStoreProvider),
        listings: ref.watch(listingRepositoryProvider),
        // The policy endpoint requires auth and reflects the signed-in
        // account's seller type; an anonymous author gets the safe
        // personal-seller default (ListingFormController.policy) instead
        // and the server re-validates for real once they log in to submit.
        policyRepository: anonymous
            ? null
            : ref.watch(listingPolicyRepositoryProvider),
        listingId: scope.listingId,
      )..initialize();
    });

final listingUploadDioProvider = Provider<Dio>((ref) {
  final dio = Dio(
    BaseOptions(
      connectTimeout: const Duration(seconds: 20),
      sendTimeout: const Duration(minutes: 5),
      receiveTimeout: const Duration(seconds: 30),
    ),
  );
  ref.onDispose(() => dio.close(force: true));
  return dio;
});

final listingMediaCoordinatorProvider = ChangeNotifierProvider.autoDispose
    .family<ListingMediaCoordinator, ListingFormScope>((ref, scope) {
      final isAnonymous = scope.ownerId == anonymousListingOwnerId;
      final coordinator = ListingMediaCoordinator(
        ownerId: scope.ownerId,
        // ref.read, not watch: the coordinator only needs the controller
        // once (it reads live state straight off the ChangeNotifier
        // reference afterward). Watching it would rebuild — and dispose —
        // this coordinator every time picking media calls form.updateMedia,
        // which notifies the form controller's own listeners mid-pick.
        form: ref.read(listingFormControllerProvider(scope)),
        uploads: ListingMediaController(
          ApiListingMediaUploader(
            MobileMediaApi(ref.watch(dioProvider)),
            ref.watch(listingUploadDioProvider),
            ref.watch(dioProvider),
            isAnonymous: isAnonymous,
          ),
        ),
        picker: ImagePickerListingMediaPicker(ImagePicker()),
        files: PrivateListingMediaFileStore(),
        isAnonymous: isAnonymous,
        listingId: scope.listingId,
      );
      coordinator.initialize();
      return coordinator;
    });

final mobileListingsApiProvider = Provider<MobileListingsApi>(
  (ref) => MobileListingsApi(ref.watch(dioProvider)),
);

final listingRepositoryProvider = Provider<ListingRepository>(
  (ref) => ListingRepositoryImpl(
    ApiListingRemoteDataSource(ref.watch(mobileListingsApiProvider)),
    const FailureMapper(),
  ),
);

final listingManagementRepositoryProvider =
    Provider<ListingManagementRepository>(
      (ref) => ListingManagementRepositoryImpl(
        ApiListingManagementRemoteDataSource(
          ref.watch(mobileListingsApiProvider),
        ),
        const FailureMapper(),
      ),
    );

final managedListingsControllerProvider = ChangeNotifierProvider.autoDispose(
  (ref) => ManagedListingsController(
    ref.watch(listingRepositoryProvider),
    ref.watch(listingManagementRepositoryProvider),
  )..load(),
);

final listingSubmitControllerProvider = ChangeNotifierProvider.autoDispose
    .family<ListingSubmitController, ListingFormScope>((ref, scope) {
      return ListingSubmitController(
        ownerId: scope.ownerId,
        repository: ref.watch(listingRepositoryProvider),
        drafts: ref.watch(listingDraftStoreProvider),
        files: PrivateListingMediaFileStore(),
      );
    });
