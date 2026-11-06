import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/inquiries/data/inquiries_repository_impl.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/dealer_inquiry_repository.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';

final class DealerInquiryRepositoryImpl implements DealerInquiryRepository {
  const DealerInquiryRepositoryImpl(this._inquiries, this._dashboard, this._failureMapper);

  final MobileInquiryControllerApi _inquiries;
  final MobileDashboardApi _dashboard;
  final FailureMapper _failureMapper;

  @override
  Future<Result<InquiryPage>> byStage(InquiryDealerStage stage, {int page = 0}) =>
      _guard(() async {
        final source = (await _inquiries.list(page: page, size: 20, dealerStatus: stage.code)).data;
        return InquiryPage(
          items: (source?.items ?? const []).map(InquiriesRepositoryImpl.mapThread).toList(),
          page: source?.page ?? page,
          hasNextPage: source?.hasNextPage ?? false,
          totalItems: source?.totalItems ?? 0,
        );
      });

  @override
  Future<Result<Map<InquiryDealerStage, int>>> stageCounts() => _guard(() async {
    final data = (await _dashboard.inquiryStatusCounts()).data ?? const {};
    return {
      for (final stage in InquiryDealerStage.values) stage: data[stage.code] ?? 0,
    };
  });

  @override
  Future<Result<({InquiryDealerStage? stage, String? note})>> update(
    int inquiryId, {
    InquiryDealerStage? stage,
    String? note,
  }) => _guard(() async {
    final data = (await _dashboard.updateInquiry(
      id: inquiryId,
      updateDealerInquiryRequest: UpdateDealerInquiryRequest(
        dealerStatus: stage == null
            ? null
            : UpdateDealerInquiryRequestDealerStatusEnum.values.firstWhere((e) => e.value == stage.code),
        dealerNote: note,
      ),
    ))
        .data;
    return (
      stage: InquiryDealerStage.fromCode(data?.dealerStatus?.value),
      note: data?.dealerNote,
    );
  });

  @override
  Future<Result<List<ReplyTemplate>>> templates() => _guard(() async {
    final data = (await _dashboard.replyTemplates()).data ?? const <ReplyTemplateResponse>[];
    return [for (final t in data) _template(t)];
  });

  @override
  Future<Result<ReplyTemplate>> saveTemplate({int? id, required String title, required String body}) =>
      _guard(() async {
        final request = ReplyTemplateRequest(title: title.trim(), body: body.trim());
        final data = id == null
            ? (await _dashboard.createReplyTemplate(replyTemplateRequest: request)).data
            : (await _dashboard.updateReplyTemplate(id: id, replyTemplateRequest: request)).data;
        if (data == null) throw const FormatException('Template response is empty');
        return _template(data);
      });

  @override
  Future<Result<void>> deleteTemplate(int id) =>
      _guard<void>(() async {
        await _dashboard.deleteReplyTemplate(id: id);
      });

  static ReplyTemplate _template(ReplyTemplateResponse t) =>
      ReplyTemplate(id: t.id ?? 0, title: t.title ?? '', body: t.body ?? '');

  Future<Result<T>> _guard<T>(Future<T> Function() operation) async {
    try {
      return Success(await operation());
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }
}
