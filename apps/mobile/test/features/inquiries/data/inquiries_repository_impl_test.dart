import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/inquiries/data/inquiries_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/inquiries/data/inquiries_repository_impl.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';

void main() {
  test('maps a thread with messages and viewer role', () async {
    final repository = InquiriesRepositoryImpl(
      _Remote(
        detailResponse: InquiryResponse(
          id: 9,
          viewerRole: InquiryResponseViewerRoleEnum.SELLER,
          read: true,
          canSend: true,
          awaitingYourReply: false,
          message: ' Salam ',
          contactName: ' Buyer Name ',
          contactPhone: '+994501112233',
          carId: 42,
          carTitle: 'BMW X5',
          messages: [
            InquiryMessageResponse(
              id: 1,
              sender: InquiryMessageResponseSenderEnum.BUYER,
              body: ' Salam ',
            ),
          ],
        ),
      ),
      const FailureMapper(),
    );

    final result = await repository.getInquiry(9);

    final thread = (result as Success<InquiryThread>).value;
    expect(thread.id, 9);
    expect(thread.role, InquiryRole.seller);
    expect(thread.messages.single.role, InquiryRole.buyer);
    expect(thread.messages.single.body, 'Salam');
    expect(thread.listingId, 42);
    expect(thread.preview, 'Salam');
    expect(thread.contactPhone, '+994501112233');
  });

  test('maps a null contactPhone through untouched', () async {
    final repository = InquiriesRepositoryImpl(
      _Remote(
        detailResponse: InquiryResponse(
          id: 9,
          viewerRole: InquiryResponseViewerRoleEnum.SELLER,
        ),
      ),
      const FailureMapper(),
    );

    final result = await repository.getInquiry(9);

    final thread = (result as Success<InquiryThread>).value;
    expect(thread.contactPhone, isNull);
  });

  test('rejects a thread response missing an id', () async {
    final repository = InquiriesRepositoryImpl(
      _Remote(detailResponse: InquiryResponse()),
      const FailureMapper(),
    );

    final result = await repository.getInquiry(9);

    expect(result, isA<Failure<InquiryThread>>());
    expect(
      (result as Failure<InquiryThread>).failure,
      isA<UnexpectedFailure>(),
    );
  });

  test('sendMessage forwards the trimmed body and submission key', () async {
    final remote = _Remote(
      sendResponse: InquiryResponse(
        id: 9,
        viewerRole: InquiryResponseViewerRoleEnum.BUYER,
      ),
    );
    final repository = InquiriesRepositoryImpl(remote, const FailureMapper());

    final result = await repository.sendMessage(9, '  Salam  ', 'key-0001');

    expect(result, isA<Success<InquiryThread>>());
    expect(remote.lastSendArgs, (9, 'Salam', 'key-0001'));
  });

  test('sendMessage maps a remote failure instead of throwing', () async {
    final repository = InquiriesRepositoryImpl(
      _Remote(sendError: StateError('boom')),
      const FailureMapper(),
    );

    final result = await repository.sendMessage(9, 'Salam', 'key-0001');

    expect(result, isA<Failure<InquiryThread>>());
  });

  test('maps a page of thread previews', () async {
    final repository = InquiriesRepositoryImpl(
      _Remote(
        pageResponse: MobileInquiryPageResponse(
          items: [
            InquiryResponse(
              id: 1,
              viewerRole: InquiryResponseViewerRoleEnum.BUYER,
            ),
          ],
          page: 2,
          hasNextPage: true,
          totalItems: 11,
        ),
      ),
      const FailureMapper(),
    );

    final result = await repository.getInquiries(page: 2);

    final page = (result as Success<InquiryPage>).value;
    expect(page.items.single.id, 1);
    expect(page.page, 2);
    expect(page.hasNextPage, isTrue);
    expect(page.totalItems, 11);
  });
}

final class _Remote implements InquiriesRemoteDataSource {
  _Remote({
    this.detailResponse,
    this.sendResponse,
    this.pageResponse,
    this.sendError,
  });

  final InquiryResponse? detailResponse;
  final InquiryResponse? sendResponse;
  final MobileInquiryPageResponse? pageResponse;
  final Object? sendError;
  (int, String, String)? lastSendArgs;

  @override
  Future<MobileInquiryPageResponse> list({
    required int page,
    required int size,
  }) async => pageResponse!;

  @override
  Future<InquiryResponse> detail(int id) async => detailResponse!;

  @override
  Future<InquiryResponse> send(
    int id,
    String message,
    String submissionKey,
  ) async {
    lastSendArgs = (id, message, submissionKey);
    if (sendError != null) throw sendError!;
    return sendResponse!;
  }

  @override
  Future<InquiryResponse> create(int listingId, String message) async =>
      throw UnimplementedError();

  @override
  Future<InquiryResponse> markRead(int id) async => throw UnimplementedError();

  @override
  Future<int> unreadCount() async => 0;

  @override
  Future<String> realtimeTicket() async => 'ticket';
}
