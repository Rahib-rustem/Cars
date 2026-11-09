import 'package:test/test.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

/// tests for MobileDealerApi
void main() {
  final instance = AvtolineMobileApi().getMobileDealerApi();

  group(MobileDealerApi, () {
    //Future<BusinessApplicationResponse> getBusinessApplication() async
    test('test getBusinessApplication', () async {
      // TODO
    });

    //Future<MobileCatalogPageResponse> getDealerListings(int dealerId, Pageable pageable, { String make }) async
    test('test getDealerListings', () async {
      // TODO
    });

    //Future<List<DealerMakeCount>> getDealerMakes(int dealerId) async
    test('test getDealerMakes', () async {
      // TODO
    });

    //Future<MobileDealerSummaryPageResponse> getDealers(Pageable pageable, { String search }) async
    test('test getDealers', () async {
      // TODO
    });

    //Future<MobileDealerProfileResponse> getProfile(String slug) async
    test('test getProfile', () async {
      // TODO
    });

    //Future<BusinessApplicationResponse> submitBusinessApplication(BusinessApplicationRequest businessApplicationRequest) async
    test('test submitBusinessApplication', () async {
      // TODO
    });
  });
}
