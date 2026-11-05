import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';

/// The salon's side of its inquiries — same endpoints/rules as web's
/// `/dashboard/inquiries` (stage, private note, counts, quick replies).
abstract interface class DealerInquiryRepository {
  Future<Result<InquiryPage>> byStage(InquiryDealerStage stage, {int page = 0});

  Future<Result<Map<InquiryDealerStage, int>>> stageCounts();

  /// Either or both; `null` leaves a field unchanged, an empty note clears it.
  Future<Result<({InquiryDealerStage? stage, String? note})>> update(
    int inquiryId, {
    InquiryDealerStage? stage,
    String? note,
  });

  Future<Result<List<ReplyTemplate>>> templates();

  Future<Result<ReplyTemplate>> saveTemplate({int? id, required String title, required String body});

  Future<Result<void>> deleteTemplate(int id);
}
