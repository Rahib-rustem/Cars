import 'package:test/test.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

/// tests for MobileDashboardApi
void main() {
  final instance = AvtolineMobileApi().getMobileDashboardApi();

  group(MobileDashboardApi, () {
    //Future<ReplyTemplateResponse> createReplyTemplate(ReplyTemplateRequest replyTemplateRequest) async
    test('test createReplyTemplate', () async {
      // TODO
    });

    //Future deleteReplyTemplate(int id) async
    test('test deleteReplyTemplate', () async {
      // TODO
    });

    //Future<Map<String, int>> inquiryStatusCounts() async
    test('test inquiryStatusCounts', () async {
      // TODO
    });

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

    //Future<List<ReplyTemplateResponse>> replyTemplates() async
    test('test replyTemplates', () async {
      // TODO
    });

    //Future<DealerStatsResponse> stats({ String period }) async
    test('test stats', () async {
      // TODO
    });

    //Future<DashboardInquiryResponse> updateInquiry(int id, UpdateDealerInquiryRequest updateDealerInquiryRequest) async
    test('test updateInquiry', () async {
      // TODO
    });

    //Future<ReplyTemplateResponse> updateReplyTemplate(int id, ReplyTemplateRequest replyTemplateRequest) async
    test('test updateReplyTemplate', () async {
      // TODO
    });
  });
}
