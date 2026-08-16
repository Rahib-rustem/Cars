import 'dart:async';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiries_repository.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/inquiries_controller.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/inquiry_detail_controller.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('inbox appends the next page without losing existing threads', () async {
    final repository = _InquiriesRepository(
      pages: [
        const Success(
          InquiryPage(
            items: [_thread1],
            page: 0,
            hasNextPage: true,
            totalItems: 2,
          ),
        ),
        const Success(
          InquiryPage(
            items: [_thread2],
            page: 1,
            hasNextPage: false,
            totalItems: 2,
          ),
        ),
      ],
    );
    final controller = InquiriesController(repository);

    await controller.load();
    await controller.loadMore();

    expect(controller.page?.items.map((item) => item.id), [1, 2]);
    expect(controller.page?.hasNextPage, isFalse);
  });

  test(
    'markThreadRead flips just that thread\'s read flag in the already-'
    'loaded page, leaving others untouched — the list previously kept '
    'showing a thread as unread after it had actually been read on the '
    'detail screen and the user navigated back',
    () async {
      final repository = _InquiriesRepository(
        pages: [
          const Success(
            InquiryPage(
              items: [_thread1, _thread2],
              page: 0,
              hasNextPage: false,
              totalItems: 2,
            ),
          ),
        ],
      );
      final controller = InquiriesController(repository);
      await controller.load();

      controller.markThreadRead(_thread1.id);

      expect(controller.page?.items[0].read, isTrue);
      expect(controller.page?.items[1].read, _thread2.read);
    },
  );

  test('markThreadRead is a no-op before any page has loaded', () async {
    final controller = InquiriesController(_InquiriesRepository());

    controller.markThreadRead(1);

    expect(controller.page, isNull);
  });

  test('opening unread detail marks it read', () async {
    final repository = _InquiriesRepository(
      detail: const Success(_thread1),
      marked: const Success(_readThread1),
    );
    final controller = InquiryDetailController(repository, 1);

    await controller.load();

    expect(repository.markedIds, [1]);
    expect(controller.thread?.read, isTrue);
  });

  test('send prevents duplicate submit and keeps draft on failure', () async {
    final pending = Completer<Result<InquiryThread>>();
    final repository = _InquiriesRepository(
      detail: const Success(_readThread1),
      pendingSend: pending,
    );
    final controller = InquiryDetailController(repository, 1);
    await controller.load();

    final first = controller.send(' Salam ');
    expect(controller.sending, isTrue);
    expect(await controller.send('duplicate'), isFalse);
    expect(repository.sent, hasLength(1));
    expect(repository.sent.single.$1, 1);
    expect(repository.sent.single.$2, 'Salam');
    pending.complete(const Failure(NetworkFailure()));

    expect(await first, isFalse);
    expect(controller.failure, isA<NetworkFailure>());
  });

  test(
    'retrying the same message after a failure reuses the idempotency key',
    (() async {
      var callCount = 0;
      final repository =
          _InquiriesRepository(detail: const Success(_readThread1))
            ..sendResultOverride = () {
              callCount++;
              return callCount == 1
                  ? const Failure(NetworkFailure())
                  : const Success(_readThread1);
            };
      final controller = InquiryDetailController(repository, 1);
      await controller.load();

      expect(await controller.send('Salam'), isFalse);
      expect(await controller.send('Salam'), isTrue);

      expect(repository.sent, hasLength(2));
      expect(repository.sent[0].$3, repository.sent[1].$3);
    }),
  );

  test('sending a different message after success uses a fresh key', () async {
    final repository = _InquiriesRepository(
      detail: const Success(_readThread1),
    );
    final controller = InquiryDetailController(repository, 1);
    await controller.load();

    expect(await controller.send('Salam'), isTrue);
    expect(await controller.send('Necəsən'), isTrue);

    expect(repository.sent, hasLength(2));
    expect(repository.sent[0].$3, isNot(repository.sent[1].$3));
  });
}

const _thread1 = InquiryThread(
  id: 1,
  role: InquiryRole.buyer,
  messages: [],
  read: false,
  canSend: true,
  awaitingYourReply: true,
);
const _readThread1 = InquiryThread(
  id: 1,
  role: InquiryRole.buyer,
  messages: [],
  read: true,
  canSend: true,
  awaitingYourReply: true,
);
const _thread2 = InquiryThread(
  id: 2,
  role: InquiryRole.seller,
  messages: [],
  read: true,
  canSend: true,
  awaitingYourReply: false,
);

final class _InquiriesRepository implements InquiriesRepository {
  _InquiriesRepository({
    this.pages = const [],
    this.detail = const Failure(UnexpectedFailure()),
    this.marked = const Failure(UnexpectedFailure()),
    this.pendingSend,
  });
  final List<Result<InquiryPage>> pages;
  final Result<InquiryThread> detail;
  final Result<InquiryThread> marked;
  final Completer<Result<InquiryThread>>? pendingSend;
  Result<InquiryThread> Function()? sendResultOverride;
  final List<int> markedIds = [];
  final List<(int, String, String)> sent = [];
  int pageIndex = 0;

  @override
  Future<Result<InquiryPage>> getInquiries({
    int page = 0,
    int size = 20,
  }) async => pages[pageIndex++];
  @override
  Future<Result<InquiryThread>> getInquiry(int id) async => detail;
  @override
  Future<Result<InquiryThread>> markRead(int id) async {
    markedIds.add(id);
    return marked;
  }

  @override
  Future<Result<InquiryThread>> sendMessage(
    int id,
    String message,
    String submissionKey,
  ) {
    sent.add((id, message, submissionKey));
    if (sendResultOverride case final override?) {
      return Future.value(override());
    }
    return pendingSend?.future ?? Future.value(const Success(_readThread1));
  }

  @override
  Future<Result<InquiryThread>> createInquiry(int listingId, String message) =>
      throw UnimplementedError();
  @override
  Future<Result<int>> getUnreadCount() async => const Success(0);
  @override
  Future<Result<String>> createRealtimeTicket() async =>
      const Success('ticket');
}
