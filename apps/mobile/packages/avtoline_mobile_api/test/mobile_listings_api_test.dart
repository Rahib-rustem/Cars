import 'package:test/test.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

/// tests for MobileListingsApi
void main() {
  final instance = AvtolineMobileApi().getMobileListingsApi();

  group(MobileListingsApi, () {
    //Future<PriceOutlierAssessment> assessPrice(PriceAssessmentRequest priceAssessmentRequest) async
    test('test assessPrice', () async {
      // TODO
    });

    //Future<BulkListingResponse> bulk(BulkListingRequest bulkListingRequest) async
    test('test bulk', () async {
      // TODO
    });

    //Future<CarResponse> bump(int id) async
    test('test bump', () async {
      // TODO
    });

    //Future<CarResponse> createListing(String idempotencyKey, CreateCarRequest createCarRequest) async
    test('test createListing', () async {
      // TODO
    });

    //Future<CustomsDutyEstimate> customsPreview(CustomsDutyRequest customsDutyRequest) async
    test('test customsPreview', () async {
      // TODO
    });

    //Future deleteListing(int id) async
    test('test deleteListing', () async {
      // TODO
    });

    //Future<HasReportedResponse> hasReported(int id) async
    test('test hasReported', () async {
      // TODO
    });

    //Future<CarResponse> listingForEditing(int id) async
    test('test listingForEditing', () async {
      // TODO
    });

    //Future<CarResponse> markSold(int id) async
    test('test markSold', () async {
      // TODO
    });

    //Future<MobileListingPageResponse> myListings({ String status, int page, int size }) async
    test('test myListings', () async {
      // TODO
    });

    //Future<MobileListingPolicyResponse> policy() async
    test('test policy', () async {
      // TODO
    });

    //Future report(int id, ReportListingRequest reportListingRequest) async
    test('test report', () async {
      // TODO
    });

    //Future<CarResponse> updateListing(int id, CreateCarRequest createCarRequest) async
    test('test updateListing', () async {
      // TODO
    });
  });
}
