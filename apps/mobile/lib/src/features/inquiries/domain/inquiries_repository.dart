import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';

abstract interface class InquiriesRepository {
  Future<Result<InquiryPage>> getInquiries({int page = 0, int size = 20});
  Future<Result<InquiryThread>> getInquiry(int id);
  Future<Result<InquiryThread>> sendMessage(
    int id,
    String message,
    String submissionKey,
  );
  Future<Result<InquiryThread>> createInquiry(int listingId, String message);
  Future<Result<InquiryThread>> markRead(int id);
  Future<Result<int>> getUnreadCount();
  Future<Result<String>> createRealtimeTicket();
}
