import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/listings/domain/listing_commercial_details.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_contact_details.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_draft_item.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_request_mapper.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_selection.dart';

void main() {
  test('maps ordered confirmed media and canonical catalog values', () {
    final request = const ListingRequestMapper().map(
      ListingDraft(
        makeName: 'BMW',
        modelName: 'X5',
        year: 2024,
        vehicle: ListingVehicleSelection(
          categoryName: 'SUV',
          fuelTypeId: 'petrol',
          fuelTypeName: 'Benzin',
          gearName: 'Tam ötürücü',
          transmissionId: 'automatic',
          transmissionName: 'Avtomat (AT)',
        ),
        commercial: ListingCommercialDetails(
          price: '45000,50',
          mileage: '12000',
          condition: ListingCondition.used,
        ),
        contact: ListingContactDetails(
          colorId: 'black',
          colorName: 'Qara',
          contactName: ' Rahib ',
          contactPhone: '+994501112233',
        ),
        media: [
          _image('first', width: 1280, height: 960),
          _image('second'),
          _image('third'),
        ],
      ),
    );

    expect(request.imageUrls.first, 'https://media/first.jpg');
    expect(request.imageDimensions?.first.width, 1280);
    expect(request.price, 45000.5);
    expect(request.contactName, 'Rahib');
    expect(request.fuelType.value, 'GASOLINE');
    expect(request.transmission.value, 'AUTOMATIC');
    expect(request.availableByOrder, isFalse);
  });

  test('maps by-order flag and enforces server-provided photo minimum', () {
    final draft = ListingDraft(
      makeName: 'BMW',
      modelName: 'X5',
      year: 2024,
      vehicle: const ListingVehicleSelection(
        fuelTypeName: 'Benzin',
        transmissionName: 'Avtomat (AT)',
      ),
      commercial: const ListingCommercialDetails(
        price: '45000',
        mileage: '0',
        condition: ListingCondition.newVehicle,
        availableByOrder: true,
      ),
      contact: const ListingContactDetails(
        colorName: 'Qara',
        contactName: 'Rahib',
        contactPhone: '+994501112233',
      ),
      media: [_image('1'), _image('2'), _image('3')],
    );

    expect(
      () => const ListingRequestMapper().map(draft, minimumImages: 7),
      throwsFormatException,
    );
  });

  test('rejects fewer than three confirmed images', () {
    expect(
      () => const ListingRequestMapper().map(const ListingDraft()),
      throwsFormatException,
    );
  });
}

ListingMediaDraftItem _image(String id, {int? width, int? height}) =>
    ListingMediaDraftItem(
      asset: ListingMediaAsset(
        localId: id,
        path: '/$id.jpg',
        filename: '$id.jpg',
        contentType: 'image/jpeg',
        sizeBytes: 1024,
        type: ListingMediaType.image,
      ),
      publicUrl: 'https://media/$id.jpg',
      width: width,
      height: height,
    );
