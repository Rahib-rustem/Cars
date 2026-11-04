import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/listings/domain/listing_commercial_details.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_contact_details.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_draft_item.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_request_mapper.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_disclosure.dart';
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

  test('maps engine size (litres → cc), horsepower, battery capacity, doors '
      'and seats, and leaves all five null when left blank', () {
    final withSpecs = const ListingRequestMapper().map(
      ListingDraft(
        makeName: 'BMW',
        modelName: 'X5',
        year: 2024,
        vehicle: const ListingVehicleSelection(
          fuelTypeName: 'Benzin',
          transmissionName: 'Avtomat (AT)',
          engineSize: '2.5',
          horsepower: '249',
          batteryCapacity: '75.5',
          doors: '4',
          seats: '5',
        ),
        commercial: const ListingCommercialDetails(
          price: '45000',
          mileage: '12000',
          condition: ListingCondition.used,
        ),
        contact: const ListingContactDetails(
          colorId: 'black',
          colorName: 'Qara',
          contactName: 'Rahib',
          contactPhone: '+994501112233',
        ),
        media: [_image('1'), _image('2'), _image('3')],
      ),
    );

    expect(withSpecs.engineSize, 2500);
    expect(withSpecs.horsepower, 249);
    expect(withSpecs.batteryCapacity, 75.5);
    expect(withSpecs.doors, 4);
    expect(withSpecs.seats, 5);

    final withoutSpecs = const ListingRequestMapper().map(
      ListingDraft(
        makeName: 'BMW',
        modelName: 'X5',
        year: 2024,
        vehicle: const ListingVehicleSelection(
          fuelTypeName: 'Benzin',
          transmissionName: 'Avtomat (AT)',
        ),
        commercial: const ListingCommercialDetails(
          price: '45000',
          mileage: '12000',
          condition: ListingCondition.used,
        ),
        contact: const ListingContactDetails(
          colorId: 'black',
          colorName: 'Qara',
          contactName: 'Rahib',
          contactPhone: '+994501112233',
        ),
        media: [_image('1'), _image('2'), _image('3')],
      ),
    );

    expect(withoutSpecs.engineSize, isNull);
    expect(withoutSpecs.horsepower, isNull);
    expect(withoutSpecs.batteryCapacity, isNull);
    expect(withoutSpecs.doors, isNull);
    expect(withoutSpecs.seats, isNull);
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

  test('by-order, customs included: sends the delivered price and no city', () {
    final draft = ListingDraft(
      makeName: 'Changan',
      modelName: 'Oshan X5 Plus',
      year: 2026,
      vehicle: const ListingVehicleSelection(
        fuelTypeName: 'Benzin',
        transmissionName: 'Avtomat (AT)',
      ),
      commercial: const ListingCommercialDetails(
        price: '28200',
        mileage: '0',
        condition: ListingCondition.newVehicle,
        availableByOrder: true,
        customsIncluded: true,
        bakuDeliveryPrice: '12800',
      ),
      contact: const ListingContactDetails(
        colorName: 'Qara',
        contactName: 'Rahib',
        contactPhone: '+994501112233',
        location: 'Bakı',
      ),
      media: [for (var i = 1; i <= 7; i++) _image('$i')],
    );

    final request = const ListingRequestMapper().map(draft, minimumImages: 7);
    expect(request.customsIncluded, isTrue);
    expect(request.bakuDeliveryPrice, 12800);
    expect(
      request.bakuDeliveryPriceCurrency,
      CreateCarRequestBakuDeliveryPriceCurrencyEnum.USD,
    );
    expect(request.location, isNull);

    final notIncluded = const ListingRequestMapper().map(
      draft.copyWith(
        commercial: draft.commercial.copyWith(customsIncluded: false),
      ),
      minimumImages: 7,
    );
    expect(notIncluded.bakuDeliveryPrice, isNull);
    expect(notIncluded.bakuDeliveryPriceCurrency, isNull);
  });

  test('rejects fewer than three confirmed images', () {
    expect(
      () => const ListingRequestMapper().map(const ListingDraft()),
      throwsFormatException,
    );
  });

  test(
    'maps market, equipment, condition disclosure, VIN and listing badges',
    () {
      final request = const ListingRequestMapper().map(
        ListingDraft(
          makeName: 'BMW',
          modelName: 'X5',
          year: 2024,
          vehicle: const ListingVehicleSelection(
            fuelTypeName: 'Benzin',
            transmissionName: 'Avtomat (AT)',
          ),
          disclosure: const ListingVehicleDisclosure(
            marketId: '4',
            marketName: 'Yaponiya',
            extraIds: ['abs', 'lyuk'],
            hasHit: true,
            vin: 'WBABA91060AL12345',
          ),
          commercial: const ListingCommercialDetails(
            price: '45000',
            mileage: '12000',
            condition: ListingCondition.used,
            barterPossible: true,
            creditAvailable: true,
          ),
          contact: const ListingContactDetails(
            colorId: 'black',
            colorName: 'Qara',
            contactName: 'Rahib',
            contactPhone: '+994501112233',
          ),
          media: [_image('1'), _image('2'), _image('3')],
        ),
      );

      expect(request.marketId, '4');
      expect(request.extras, ['abs', 'lyuk']);
      expect(request.hasHit, isTrue);
      expect(request.painted, isFalse);
      expect(request.vin, 'WBABA91060AL12345');
      expect(request.barterPossible, isTrue);
      expect(request.creditAvailable, isTrue);
    },
  );

  test('rejects an invalid VIN even when everything else is complete', () {
    final draft = ListingDraft(
      makeName: 'BMW',
      modelName: 'X5',
      year: 2024,
      vehicle: const ListingVehicleSelection(
        fuelTypeName: 'Benzin',
        transmissionName: 'Avtomat (AT)',
      ),
      disclosure: const ListingVehicleDisclosure(vin: 'NOT-A-VALID-VIN'),
      commercial: const ListingCommercialDetails(
        price: '45000',
        mileage: '12000',
        condition: ListingCondition.used,
      ),
      contact: const ListingContactDetails(
        colorId: 'black',
        colorName: 'Qara',
        contactName: 'Rahib',
        contactPhone: '+994501112233',
      ),
      media: [_image('1'), _image('2'), _image('3')],
    );

    expect(
      () => const ListingRequestMapper().map(draft),
      throwsFormatException,
    );
  });

  test('rejects a "new" vehicle declared as hit, repainted or for parts — '
      'same conflict web rejects', () {
    final draft = ListingDraft(
      makeName: 'BMW',
      modelName: 'X5',
      year: 2024,
      vehicle: const ListingVehicleSelection(
        fuelTypeName: 'Benzin',
        transmissionName: 'Avtomat (AT)',
      ),
      disclosure: const ListingVehicleDisclosure(hasHit: true),
      commercial: const ListingCommercialDetails(
        price: '45000',
        mileage: '0',
        condition: ListingCondition.newVehicle,
      ),
      contact: const ListingContactDetails(
        colorId: 'black',
        colorName: 'Qara',
        contactName: 'Rahib',
        contactPhone: '+994501112233',
      ),
      media: [_image('1'), _image('2'), _image('3')],
    );

    expect(
      () => const ListingRequestMapper().map(draft),
      throwsFormatException,
    );
  });

  test('rejects a draft with no color, even though contact.isValid alone '
      'no longer checks for it', () {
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
        mileage: '12000',
        condition: ListingCondition.used,
      ),
      contact: const ListingContactDetails(
        contactName: 'Rahib',
        contactPhone: '+994501112233',
      ),
      media: [_image('1'), _image('2'), _image('3')],
    );

    expect(
      () => const ListingRequestMapper().map(draft),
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
