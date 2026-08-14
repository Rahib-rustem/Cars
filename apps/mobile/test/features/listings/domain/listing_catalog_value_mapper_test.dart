import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_value_mapper.dart';

void main() {
  group('mapListingFuelType', () {
    test('maps every fallback fuel option to a valid backend enum', () {
      expect(
        mapListingFuelType('Benzin'),
        CreateCarRequestFuelTypeEnum.GASOLINE,
      );
      expect(mapListingFuelType('Dizel'), CreateCarRequestFuelTypeEnum.DIESEL);
      expect(
        mapListingFuelType('Elektrik'),
        CreateCarRequestFuelTypeEnum.ELECTRIC,
      );
      expect(mapListingFuelType('Hibrid'), CreateCarRequestFuelTypeEnum.HYBRID);
      expect(
        mapListingFuelType('Plug-in hibrid'),
        CreateCarRequestFuelTypeEnum.PLUG_IN_HYBRID,
      );
      expect(mapListingFuelType('Qaz (LPG)'), CreateCarRequestFuelTypeEnum.LPG);
      expect(mapListingFuelType('CNG'), CreateCarRequestFuelTypeEnum.CNG);
    });

    test('also recognizes the catalog\'s own "Elektro" wording', () {
      expect(
        mapListingFuelType('Elektro'),
        CreateCarRequestFuelTypeEnum.ELECTRIC,
      );
    });

    test('returns null for unrecognized text', () {
      expect(mapListingFuelType('unknown'), isNull);
      expect(mapListingFuelType(null), isNull);
    });
  });

  group('mapListingTransmission', () {
    test('maps every fallback transmission option to a valid backend enum', () {
      expect(
        mapListingTransmission('Mexaniki'),
        CreateCarRequestTransmissionEnum.MANUAL,
      );
      expect(
        mapListingTransmission('Avtomat'),
        CreateCarRequestTransmissionEnum.AUTOMATIC,
      );
      expect(
        mapListingTransmission('Variator'),
        CreateCarRequestTransmissionEnum.CVT,
      );
      expect(
        mapListingTransmission('Yarıavtomat'),
        CreateCarRequestTransmissionEnum.SEMI_AUTOMATIC,
      );
    });

    test('"Yarıavtomat" is not misread as full automatic despite containing '
        '"avtomat" as a substring', () {
      expect(
        mapListingTransmission('Yarıavtomat'),
        isNot(CreateCarRequestTransmissionEnum.AUTOMATIC),
      );
    });

    test('returns null for unrecognized text', () {
      expect(mapListingTransmission('unknown'), isNull);
      expect(mapListingTransmission(null), isNull);
    });
  });
}
