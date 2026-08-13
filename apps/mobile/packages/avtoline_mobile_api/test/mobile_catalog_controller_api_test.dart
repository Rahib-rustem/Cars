import 'package:test/test.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

/// tests for MobileCatalogControllerApi
void main() {
  final instance = AvtolineMobileApi().getMobileCatalogControllerApi();

  group(MobileCatalogControllerApi, () {
    //Future<MobileCatalogDetailResponse> listing(int id) async
    test('test listing', () async {
      // TODO
    });

    //Future<MobileCatalogPageResponse> listings({ String make, String model, int yearMin, int yearMax, num priceMin, num priceMax, int page, int size }) async
    test('test listings', () async {
      // TODO
    });

    //Future<List<VehicleMakeResponse>> makes({ String q, int limit }) async
    test('test makes', () async {
      // TODO
    });

    //Future<List<VehicleModelResponse>> models(String makeId, { String q, int limit }) async
    test('test models', () async {
      // TODO
    });

    //Future<MobileContactPhoneResponse> revealContactPhone(int id) async
    test('test revealContactPhone', () async {
      // TODO
    });
  });
}
