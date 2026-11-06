import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/inquiries/data/inquiries_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiries_repository.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';

final class InquiriesRepositoryImpl implements InquiriesRepository {
  const InquiriesRepositoryImpl(this._remote, this._failureMapper);
  final InquiriesRemoteDataSource _remote;
  final FailureMapper _failureMapper;

  @override
  Future<Result<InquiryPage>> getInquiries({int page = 0, int size = 20}) =>
      _guard(() async {
        final source = await _remote.list(page: page, size: size);
        return InquiryPage(
          items: (source.items ?? const []).map(_thread).toList(),
          page: source.page ?? page,
          hasNextPage: source.hasNextPage ?? false,
          totalItems: source.totalItems ?? 0,
        );
      });

  @override
  Future<Result<InquiryThread>> getInquiry(int id) =>
      _guard(() async => _thread(await _remote.detail(id)));

  @override
  Future<Result<InquiryThread>> sendMessage(
    int id,
    String message,
    String submissionKey,
  ) => _guard(
    () async => _thread(await _remote.send(id, message.trim(), submissionKey)),
  );

  @override
  Future<Result<InquiryThread>> createInquiry(int listingId, String message) =>
      _guard(
        () async => _thread(await _remote.create(listingId, message.trim())),
      );

  @override
  Future<Result<InquiryThread>> markRead(int id) =>
      _guard(() async => _thread(await _remote.markRead(id)));

  @override
  Future<Result<int>> getUnreadCount() => _guard(_remote.unreadCount);

  @override
  Future<Result<String>> createRealtimeTicket() =>
      _guard(_remote.realtimeTicket);

  Future<Result<T>> _guard<T>(Future<T> Function() operation) async {
    try {
      return Success(await operation());
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  /// Also used by the salon's stage-filtered list ([DealerInquiryRepositoryImpl]).
  static InquiryThread mapThread(InquiryResponse source) => _thread(source);

  static InquiryThread _thread(InquiryResponse source) {
    final id = source.id;
    if (id == null) throw const FormatException('Inquiry id is missing');
    final role = source.viewerRole == InquiryResponseViewerRoleEnum.SELLER
        ? InquiryRole.seller
        : InquiryRole.buyer;
    return InquiryThread(
      id: id,
      role: role,
      messages: (source.messages ?? const []).map(_message).toList(),
      read: source.read ?? true,
      canSend: source.canSend ?? false,
      awaitingYourReply: source.awaitingYourReply ?? false,
      preview: source.message?.trim() ?? '',
      contactName: source.contactName?.trim() ?? '',
      contactPhone: source.contactPhone,
      listingId: source.carId,
      listingTitle: source.carTitle?.trim() ?? '',
      listingImageUrl: source.carImageUrl,
      lastMessageAt: source.lastMessageAt,
      dealerStage: InquiryDealerStage.fromCode(source.dealerStatus?.value),
      dealerNote: source.dealerNote,
    );
  }

  static InquiryMessage _message(InquiryMessageResponse source) {
    final id = source.id;
    if (id == null) {
      throw const FormatException('Inquiry message id is missing');
    }
    return InquiryMessage(
      id: id,
      role: source.sender == InquiryMessageResponseSenderEnum.SELLER
          ? InquiryRole.seller
          : InquiryRole.buyer,
      body: source.body?.trim() ?? '',
      createdAt: source.createdAt,
      sentByName: source.sentByName,
    );
  }
}
