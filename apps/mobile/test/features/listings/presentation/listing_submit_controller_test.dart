import 'dart:async';

import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/listings/domain/listing_price_assessment.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_commercial_details.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_contact_details.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft_store.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_draft_item.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_file_store.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing_page.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_selection.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_submit_controller.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_customs_preview.dart';

void main() {
  test('concurrent taps share one submit and cleanup after success', () async {
    final repository = _Repository();
    final drafts = _Drafts();
    final files = _Files();
    final controller = ListingSubmitController(
      ownerId: 42,
      repository: repository,
      drafts: drafts,
      files: files,
    );

    final first = controller.submit(_validDraft);
    final second = controller.submit(_validDraft);
    expect(repository.calls, 1);
    repository.completer.complete(Success(CarResponse(id: 99)));

    expect(await first, isTrue);
    expect(await second, isTrue);
    expect(drafts.cleared, isTrue);
    expect(files.cleared, isTrue);
    expect(controller.listingId, 99);
  });

  test('invalid draft fails locally without calling the repository', () async {
    final repository = _Repository();
    final controller = ListingSubmitController(
      ownerId: 42,
      repository: repository,
      drafts: _Drafts(),
      files: _Files(),
    );

    expect(await controller.submit(const ListingDraft()), isFalse);
    expect(repository.calls, 0);
    expect(controller.failure?.code, 'unexpected');
  });
}

final _validDraft = ListingDraft(
  submissionKey: 'mobile-submit-key-0001',
  makeName: 'BMW',
  modelName: 'X5',
  year: 2024,
  vehicle: const ListingVehicleSelection(
    fuelTypeId: 'petrol',
    fuelTypeName: 'Benzin',
    transmissionId: 'automatic',
    transmissionName: 'Avtomat',
  ),
  commercial: const ListingCommercialDetails(
    price: '1',
    mileage: '0',
    condition: ListingCondition.used,
  ),
  contact: const ListingContactDetails(
    colorId: 'black',
    colorName: 'Qara',
    contactName: 'Rahib',
    contactPhone: '+994501112233',
  ),
  media: ['1', '2', '3']
      .map(
        (id) => ListingMediaDraftItem(
          asset: ListingMediaAsset(
            localId: id,
            path: '/$id.jpg',
            filename: '$id.jpg',
            contentType: 'image/jpeg',
            sizeBytes: 1024,
            type: ListingMediaType.image,
          ),
          publicUrl: 'https://media/$id.jpg',
        ),
      )
      .toList(),
);

final class _Repository implements ListingRepository {
  final completer = Completer<Result<CarResponse>>();
  var calls = 0;
  @override
  Future<Result<ListingDraft>> editDraft(int listingId) =>
      throw UnimplementedError();

  @override
  Future<Result<ManagedListingPage>> mine({
    int page = 0,
    int size = 20,
  }) async => const Success(
    ManagedListingPage(items: [], page: 0, totalItems: 0, hasNextPage: false),
  );

  @override
  Future<Result<CarResponse>> save({
    required CreateCarRequest request,
    required String submissionKey,
    int? listingId,
  }) {
    calls++;
    return completer.future;
  }

  @override
  Future<Result<ListingCustomsPreview>> customsPreview(
    ListingCustomsQuery query,
  ) async => const Success(ListingCustomsPreview(totalAzn: 11000));

  @override
  Future<Result<ListingPriceAssessment>> assessPrice(
    ListingPriceAssessmentQuery query,
  ) async =>
      const Success(ListingPriceAssessment(available: false, outlier: false));
}

final class _Drafts implements ListingDraftStore {
  var cleared = false;
  @override
  Future<void> clear(int ownerId, {int? listingId}) async => cleared = true;
  @override
  Future<void> clearAllForOwner(int ownerId) async => cleared = true;
  @override
  Future<ListingDraft?> read(int ownerId, {int? listingId}) async => null;
  @override
  Future<void> write(int ownerId, ListingDraft draft, {int? listingId}) async {}
}

final class _Files implements ListingMediaFileStore {
  var cleared = false;
  @override
  Future<void> clear(int ownerId, {int? listingId}) async => cleared = true;
  @override
  Future<void> delete(
    int ownerId,
    ListingMediaAsset asset, {
    int? listingId,
  }) async {}
  @override
  Future<ListingMediaAsset> persist(
    int ownerId,
    ListingMediaAsset asset, {
    int? listingId,
  }) async => asset;
}
