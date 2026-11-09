import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/dealer_inquiry_repository.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiries_repository.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/inquiries_controller.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/inquiry_detail_screen.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/widgets/inquiry_thread_tile.dart';

/// Phase 3 on mobile — same rules as web's InquiriesView / DealerInquiryBar.
void main() {
  const salonThread = InquiryThread(
    id: 9,
    role: InquiryRole.seller,
    messages: [],
    read: true,
    canSend: true,
    awaitingYourReply: false,
    contactName: 'Elvin',
    listingId: 77,
    listingTitle: 'Kia Sportage',
    dealerStage: InquiryDealerStage.contacted,
  );

  Widget app(Widget child) => MaterialApp(
    locale: const Locale('az'),
    localizationsDelegates: AppLocalizations.localizationsDelegates,
    supportedLocales: AppLocalizations.supportedLocales,
    home: Scaffold(body: child),
  );

  test('stage filter: the inbox comes from the salon list for that stage, back to all on null', () async {
    final inbox = _Inbox();
    final dealer = _Dealer();
    final controller = InquiriesController(inbox, dealer);

    await controller.load();
    await controller.selectStage(InquiryDealerStage.negotiating);
    await controller.selectStage(InquiryDealerStage.negotiating);
    await controller.selectStage(null);

    expect(dealer.stagesAsked, [InquiryDealerStage.negotiating], reason: 'same stage twice → one call');
    expect(inbox.calls, 2);
    await controller.loadStageCounts();
    expect(controller.stageCounts?[InquiryDealerStage.newLead], 3);
  });

  testWidgets('a salon thread shows its stage; a buyer thread does not', (tester) async {
    await tester.pumpWidget(app(Column(children: [
      InquiryThreadTile(thread: salonThread, onTap: () {}),
      InquiryThreadTile(
        thread: const InquiryThread(id: 10, role: InquiryRole.buyer, messages: [], read: true, canSend: true, awaitingYourReply: false),
        onTap: () {},
      ),
    ])));

    expect(find.byKey(const Key('inquiryStage-9')), findsOneWidget);
    expect(find.text('Əlaqə saxlanıldı'), findsOneWidget);
    expect(find.byKey(const Key('inquiryStage-10')), findsNothing);
  });

  testWidgets('sheet: pick a stage, write a note, save → the server answer is returned', (tester) async {
    final dealer = _Dealer();
    ({InquiryDealerStage? stage, String? note})? popped;
    await tester.pumpWidget(app(Builder(builder: (context) => TextButton(
      onPressed: () async {
        popped = await showModalBottomSheet(
          context: context,
          isScrollControlled: true,
          builder: (_) => DealerInquirySheet(thread: salonThread, repository: dealer),
        );
      },
      child: const Text('open'),
    ))));
    await tester.tap(find.text('open'));
    await tester.pumpAndSettle();

    await tester.tap(find.byKey(const Key('stage-SOLD')));
    await tester.enterText(find.byKey(const Key('dealerNote')), 'Cümə gələcək');
    await tester.tap(find.text('Yadda saxla'));
    await tester.pumpAndSettle();

    expect(dealer.updates.single, (9, InquiryDealerStage.sold, 'Cümə gələcək'));
    expect(popped?.stage, InquiryDealerStage.sold);
    expect(popped?.note, 'Cümə gələcək');
  });

  testWidgets('sheet: a refused save stays open and shows the reason', (tester) async {
    final dealer = _Dealer()..fail = true;
    await tester.pumpWidget(app(DealerInquirySheet(thread: salonThread, repository: dealer)));

    await tester.tap(find.text('Yadda saxla'));
    await tester.pumpAndSettle();

    expect(find.text('Saxlanılmadı: inquiry.not_found'), findsOneWidget);
  });
}

final class _Inbox implements InquiriesRepository {
  int calls = 0;

  @override
  Future<Result<InquiryPage>> getInquiries({int page = 0, int size = 20}) async {
    calls++;
    return const Success(InquiryPage(items: [], page: 0, hasNextPage: false, totalItems: 0));
  }

  @override
  dynamic noSuchMethod(Invocation invocation) => throw UnimplementedError();
}

final class _Dealer implements DealerInquiryRepository {
  final List<InquiryDealerStage> stagesAsked = [];
  final List<(int, InquiryDealerStage?, String?)> updates = [];
  bool fail = false;

  @override
  Future<Result<InquiryPage>> byStage(InquiryDealerStage stage, {int page = 0}) async {
    stagesAsked.add(stage);
    return const Success(InquiryPage(items: [], page: 0, hasNextPage: false, totalItems: 0));
  }

  @override
  Future<Result<Map<InquiryDealerStage, int>>> stageCounts() async =>
      Success({for (final s in InquiryDealerStage.values) s: s == InquiryDealerStage.newLead ? 3 : 0});

  @override
  Future<Result<({InquiryDealerStage? stage, String? note})>> update(int inquiryId, {InquiryDealerStage? stage, String? note}) async {
    if (fail) return const Failure(ServerFailure(code: 'inquiry.not_found', statusCode: 404));
    updates.add((inquiryId, stage, note));
    return Success((stage: stage, note: note));
  }

  @override
  dynamic noSuchMethod(Invocation invocation) => throw UnimplementedError();
}
