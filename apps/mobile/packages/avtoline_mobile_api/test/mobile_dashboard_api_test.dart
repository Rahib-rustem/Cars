import 'package:test/test.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

/// tests for MobileDashboardApi
void main() {
  final instance = AvtolineMobileApi().getMobileDashboardApi();

  group(MobileDashboardApi, () {
    //Future<PageDashboardInquiryResponse> recentInquiries(Pageable pageable) async
    test('test recentInquiries', () async {
      // TODO
    });

    //Future<PageMobileDashboardListingResponse> recentListings(Pageable pageable) async
    test('test recentListings', () async {
      // TODO
    });

    //Future<DealerStatsResponse> stats() async
    test('test stats', () async {
      // TODO
    });
  });
}
