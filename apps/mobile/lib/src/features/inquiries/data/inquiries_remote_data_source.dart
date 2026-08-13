import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

abstract interface class InquiriesRemoteDataSource {
  Future<MobileInquiryPageResponse> list({
    required int page,
    required int size,
  });
  Future<InquiryResponse> detail(int id);
  Future<InquiryResponse> send(int id, String message, String submissionKey);
  Future<InquiryResponse> create(int listingId, String message);
  Future<InquiryResponse> markRead(int id);
  Future<int> unreadCount();
  Future<String> realtimeTicket();
}

final class ApiInquiriesRemoteDataSource implements InquiriesRemoteDataSource {
  const ApiInquiriesRemoteDataSource(this._api);
  final MobileInquiryControllerApi _api;

  @override
  Future<MobileInquiryPageResponse> list({
    required int page,
    required int size,
  }) async =>
      _require((await _api.list(page: page, size: size)).data, 'inquiry list');

  @override
  Future<InquiryResponse> detail(int id) async =>
      _require((await _api.detail(id: id)).data, 'inquiry detail');

  @override
  Future<InquiryResponse> send(
    int id,
    String message,
    String submissionKey,
  ) async => _require(
    (await _api.send(
      id: id,
      idempotencyKey: submissionKey,
      sendInquiryRequest: SendInquiryRequest(message: message),
    )).data,
    'inquiry send',
  );

  @override
  Future<InquiryResponse> create(int listingId, String message) async =>
      _require(
        (await _api.create(
          listingId: listingId,
          sendInquiryRequest: SendInquiryRequest(message: message),
        )).data,
        'inquiry create',
      );

  @override
  Future<InquiryResponse> markRead(int id) async =>
      _require((await _api.markRead(id: id)).data, 'inquiry read');

  @override
  Future<int> unreadCount() async =>
      _require((await _api.unreadCount()).data?.count, 'unread count');

  @override
  Future<String> realtimeTicket() async =>
      _require((await _api.realtimeTicket()).data?.ticket, 'realtime ticket');

  T _require<T>(T? value, String name) {
    if (value == null) throw FormatException('Empty $name response');
    return value;
  }
}
