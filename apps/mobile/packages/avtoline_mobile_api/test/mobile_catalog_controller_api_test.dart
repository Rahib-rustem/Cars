import 'package:test/test.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

/// tests for MobileCatalogControllerApi
void main() {
  final instance = AvtolineMobileApi().getMobileCatalogControllerApi();

  group(MobileCatalogControllerApi, () {
    //Future<List<CityResponse>> cities({ String search, String acceptLanguage }) async
    test('test cities', () async {
      // TODO
    });

    //Future<MobileCatalogConfigResponse> config() async
    test('test config', () async {
      // TODO
    });

    //Future<VehicleMakesGroupedResponse> groupedMakes() async
    test('test groupedMakes', () async {
      // TODO
    });

    //Future<MobileCatalogDetailResponse> listing(int id) async
    test('test listing', () async {
      // TODO
    });

    //Future<MobileCatalogPageResponse> listings({ int id, String make, String model, int yearMin, int yearMax, num priceMin, num priceMax, int mileageMin, int mileageMax, String fuelType, String transmission, String condition, String bodyType, String location, bool availableByOrder, bool creditAvailable, bool barterPossible, String color, String drivetrain, String engineSizeMin, String engineSizeMax, int horsepowerMin, int horsepowerMax, int seats, String marketId, String sellerType, List<String> extras, bool hasHit, bool painted, bool forParts, bool vinVerified, int doors, String sort, int page, int size }) async
    test('test listings', () async {
      // TODO
    });

    //Future<List<VehicleMakeResponse>> makes({ String q, int limit }) async
    test('test makes', () async {
      // TODO
    });

    //Future<VehicleMetaResponse> meta() async
    test('test meta', () async {
      // TODO
    });

    //Future<VehicleModelProfileResponse> modelProfile(String makeId, String modelId, { String modelName, int year, String generationId, String categoryId, String categoryName, String fuelTypeId, String gearId, String transmissionId }) async
    test('test modelProfile', () async {
      // TODO
    });

    //Future<List<VehicleModelResponse>> models(String makeId, { String q, int limit }) async
    test('test models', () async {
      // TODO
    });

    //Future<List<VehiclePickerModelResponse>> pickerModels(String makeId, { String q }) async
    test('test pickerModels', () async {
      // TODO
    });

    //Future recordView(int id) async
    test('test recordView', () async {
      // TODO
    });

    //Future<MobileContactPhoneResponse> revealContactPhone(int id) async
    test('test revealContactPhone', () async {
      // TODO
    });
  });
}
