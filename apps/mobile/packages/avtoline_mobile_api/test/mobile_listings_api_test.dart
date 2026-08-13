import 'package:test/test.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

/// tests for MobileListingsApi
void main() {
  final instance = AvtolineMobileApi().getMobileListingsApi();

  group(MobileListingsApi, () {
    //Future<CarResponse> createListing(String idempotencyKey, CreateCarRequest createCarRequest) async
    test('test createListing', () async {
      // TODO
    });

    //Future<CarResponse> listingForEditing(int id) async
    test('test listingForEditing', () async {
      // TODO
    });

    //Future<MobileListingPageResponse> myListings({ String status, int page, int size }) async
    test('test myListings', () async {
      // TODO
    });

    //Future<CarResponse> updateListing(int id, CreateCarRequest createCarRequest) async
    test('test updateListing', () async {
      // TODO
    });
  });
}
