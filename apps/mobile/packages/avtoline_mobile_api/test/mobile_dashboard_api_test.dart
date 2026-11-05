import 'package:test/test.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

/// tests for MobileDashboardApi
void main() {
  final instance = AvtolineMobileApi().getMobileDashboardApi();

  group(MobileDashboardApi, () {
    //Future<ListingDailyStatsResponse> listingStats(int id, { DateTime from, DateTime to, int days }) async
    test('test listingStats', () async {
      // TODO
    });

    //Future<PageDashboardInquiryResponse> recentInquiries(Pageable pageable) async
    test('test recentInquiries', () async {
      // TODO
    });

    //Future<PageMobileDashboardListingResponse> recentListings(Pageable pageable) async
    test('test recentListings', () async {
      // TODO
    });

    //Future<DealerStatsResponse> stats({ String period }) async
    test('test stats', () async {
      // TODO
    });
  });
}
