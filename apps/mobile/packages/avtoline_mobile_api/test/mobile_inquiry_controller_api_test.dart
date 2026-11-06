import 'package:test/test.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

/// tests for MobileInquiryControllerApi
void main() {
  final instance = AvtolineMobileApi().getMobileInquiryControllerApi();

  group(MobileInquiryControllerApi, () {
    //Future<InquiryResponse> create(int listingId, SendInquiryRequest sendInquiryRequest) async
    test('test create', () async {
      // TODO
    });

    //Future<InquiryResponse> detail(int id) async
    test('test detail', () async {
      // TODO
    });

    //Future<MobileInquiryPageResponse> list({ int page, int size, String dealerStatus }) async
    test('test list', () async {
      // TODO
    });

    //Future<InquiryResponse> markRead(int id) async
    test('test markRead', () async {
      // TODO
    });

    //Future<MobileWebSocketTicketResponse> realtimeTicket() async
    test('test realtimeTicket', () async {
      // TODO
    });

    //Future<InquiryResponse> send(int id, String idempotencyKey, SendInquiryRequest sendInquiryRequest) async
    test('test send', () async {
      // TODO
    });

    //Future<MobileUnreadCountResponse> unreadCount() async
    test('test unreadCount', () async {
      // TODO
    });
  });
}
