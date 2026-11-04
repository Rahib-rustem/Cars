import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_repository_impl.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_commercial_details.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';

void main() {
  test('maps paged owner listings and moderation status', () async {
    final repository = ListingRepositoryImpl(
      _Remote(
        MobileListingPageResponse(
          page: 1,
          totalItems: 21,
          hasNextPage: false,
          items: [
            CarResponse(
              id: 7,
              make: 'BMW',
              model: 'X5',
              status: CarResponseStatusEnum.REJECTED,
              rejectionReason: 'Şəkillər aydın deyil',
              createdAt: DateTime(2026, 1, 1),
              bumpedAt: DateTime(2026, 1, 5),
            ),
          ],
        ),
      ),
      const FailureMapper(),
    );

    final result = await repository.mine(page: 1);

    final page = (result as Success).value;
    expect(page.page, 1);
    expect(page.totalItems, 21);
    expect(page.items.single.status, ManagedListingStatus.rejected);
    expect(page.items.single.rejectionReason, 'Şəkillər aydın deyil');
    expect(page.items.single.createdAt, DateTime(2026, 1, 1));
    expect(page.items.single.bumpedAt, DateTime(2026, 1, 5));
  });

  test('engine size formats a whole-litre value with no decimal, and blanks '
      'out entirely when the listing has none on file', () async {
    final wholeLiters = await ListingRepositoryImpl(
      _Remote(
        MobileListingPageResponse(),
        editResponse: CarResponse(
          id: 7,
          makeId: 'bmw',
          modelId: 'x5',
          engineSize: 2000,
          horsepower: 150,
        ),
      ),
      const FailureMapper(),
    ).editDraft(7);
    expect((wholeLiters as Success).value.vehicle.engineSize, '2');

    final none =
        await ListingRepositoryImpl(
              _Remote(
                MobileListingPageResponse(),
                editResponse: CarResponse(id: 7, makeId: 'bmw', modelId: 'x5'),
              ),
              const FailureMapper(),
            ).editDraft(7)
            as Success;
    expect(none.value.vehicle.engineSize, '');
    expect(none.value.vehicle.horsepower, '');
    expect(none.value.vehicle.doors, '');
    expect(none.value.vehicle.seats, '');
  });

  test('hydrates an editable draft with ordered existing media', () async {
    final repository = ListingRepositoryImpl(
      _Remote(
        MobileListingPageResponse(),
        editResponse: CarResponse(
          id: 7,
          makeId: 'bmw',
          make: 'BMW',
          modelId: 'x5',
          model: 'X5',
          year: 2024,
          price: 45000,
          priceCurrency: CarResponsePriceCurrencyEnum.USD,
          mileage: 12000,
          mileageUnit: CarResponseMileageUnitEnum.km,
          color: 'Qara',
          fuelType: CarResponseFuelTypeEnum.GASOLINE,
          transmission: CarResponseTransmissionEnum.AUTOMATIC,
          condition: CarResponseConditionEnum.USED,
          contactName: 'Rahib Rustəm',
          contactPhone: '+994501112233',
          engineSize: 2500,
          horsepower: 249,
          doors: 4,
          seats: 5,
          media: [
            MediaItem(
              id: 2,
              url: 'https://media/2.jpg',
              mediaType: MediaItemMediaTypeEnum.IMAGE,
              displayOrder: 1,
            ),
            MediaItem(
              id: 1,
              url: 'https://media/1.jpg',
              mediaType: MediaItemMediaTypeEnum.IMAGE,
              displayOrder: 0,
            ),
          ],
        ),
      ),
      const FailureMapper(),
    );

    final result = await repository.editDraft(7);

    final draft = (result as Success).value;
    expect(draft.listingId, 7);
    expect(draft.makeId, 'bmw');
    expect(draft.commercial.currency, ListingCurrency.usd);
    expect(draft.vehicle.fuelTypeName, 'GASOLINE');
    expect(draft.vehicle.engineSize, '2.5');
    expect(draft.vehicle.horsepower, '249');
    expect(draft.vehicle.doors, '4');
    expect(draft.vehicle.seats, '5');
    expect(draft.media.first.publicUrl, 'https://media/1.jpg');
    expect(draft.media.first.asset.origin, ListingMediaOrigin.existingListing);
  });
}

final class _Remote implements ListingRemoteDataSource {
  const _Remote(this.response, {this.editResponse});

  final MobileListingPageResponse response;
  final CarResponse? editResponse;

  @override
  Future<CarResponse> forEditing(int listingId) async => editResponse!;

  @override
  Future<MobileListingPageResponse> mine({
    required int page,
    required int size,
  }) async => response;

  @override
  Future<CarResponse> create(CreateCarRequest request, String submissionKey) =>
      throw UnimplementedError();

  @override
  Future<CarResponse> update(int id, CreateCarRequest request) =>
      throw UnimplementedError();

  @override
  Future<PriceOutlierAssessment> assessPrice(
    PriceAssessmentRequest request,
  ) async => PriceOutlierAssessment(available: false, outlier: false);

  @override
  Future<CustomsDutyEstimate> customsPreview(
    CustomsDutyRequest request,
  ) async => CustomsDutyEstimate(totalAzn: 11000);
}
