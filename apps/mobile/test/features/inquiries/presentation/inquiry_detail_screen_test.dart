import 'dart:async';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/widgets/shimmer_box.dart';
import 'package:avtoline_mobile/src/core/config/app_environment.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/platform/phone_dialer.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiries_repository.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/inquiries_providers.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/inquiry_detail_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

void main() {
  Future<void> pumpScreen(
    WidgetTester tester,
    InquiriesRepository repository, {
    PhoneDialer? phoneDialer,
  }) async {
    phoneDialer ??= _FakePhoneDialer();
    final router = GoRouter(
      initialLocation: '/',
      routes: [
        GoRoute(
          path: '/',
          builder: (_, _) => const InquiryDetailScreen(inquiryId: 7),
        ),
        GoRoute(
          path: '/catalog/:listingId',
          builder: (_, _) => const Scaffold(body: Text('detail-stub')),
        ),
      ],
    );
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          inquiriesRepositoryProvider.overrideWithValue(repository),
          appEnvironmentProvider.overrideWithValue(AppEnvironment.development),
          phoneDialerProvider.overrideWithValue(phoneDialer),
        ],
        child: MaterialApp.router(
          routerConfig: router,
          locale: const Locale('az'),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
        ),
      ),
    );
  }

  testWidgets(
    'shows alternating bubble-shaped placeholders, not a bare spinner, '
    'while the thread is loading',
    (tester) async {
      final pending = Completer<Result<InquiryThread>>();
      await pumpScreen(tester, _StallingRepository(pending));
      await tester.pump();

      expect(find.byType(ShimmerBox), findsWidgets);
      expect(find.byType(CircularProgressIndicator), findsNothing);

      pending.complete(const Success(_thread));
      await tester.pumpAndSettle();

      expect(find.byType(ShimmerBox), findsNothing);
    },
  );

  testWidgets('renders messages once the thread loads', (tester) async {
    await pumpScreen(tester, _FakeRepository(detail: const Success(_thread)));
    await tester.pumpAndSettle();

    expect(find.text('Salam, hələ satılırmı?'), findsOneWidget);
  });

  testWidgets('shows a retry button on failure', (tester) async {
    await pumpScreen(
      tester,
      _FakeRepository(detail: const Failure(NetworkFailure())),
    );
    await tester.pumpAndSettle();

    expect(find.text('Yenidən yoxla'), findsOneWidget);
  });

  testWidgets(
    'shows the listing link and counterpart name, and navigates when the '
    'listing is tapped',
    (tester) async {
      await pumpScreen(
        tester,
        _FakeRepository(detail: const Success(_threadWithContact)),
      );
      await tester.pumpAndSettle();

      // Appears both as the AppBar title and in the tappable header row.
      expect(find.text('Toyota Camry 2026'), findsNWidgets(2));
      expect(find.text('Elana bax'), findsOneWidget);
      expect(find.text('Buyer Name'), findsOneWidget);

      await tester.tap(
        find.ancestor(
          of: find.text('Elana bax'),
          matching: find.byType(InkWell),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('detail-stub'), findsOneWidget);
    },
  );

  testWidgets('dials the counterpart phone number directly, no reveal step', (
    tester,
  ) async {
    final phoneDialer = _FakePhoneDialer();
    await pumpScreen(
      tester,
      _FakeRepository(detail: const Success(_threadWithContact)),
      phoneDialer: phoneDialer,
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text('+994501112233 nömrəsinə zəng et'));
    await tester.pumpAndSettle();

    expect(phoneDialer.calls, ['+994501112233']);
  });

  testWidgets(
    'shows no header at all when there is no listing, contact name, or '
    'phone on file',
    (tester) async {
      await pumpScreen(tester, _FakeRepository(detail: const Success(_thread)));
      await tester.pumpAndSettle();

      expect(find.text('Elana bax'), findsNothing);
      expect(find.textContaining('nömrəsinə zəng et'), findsNothing);
    },
  );
}

const _thread = InquiryThread(
  id: 7,
  role: InquiryRole.buyer,
  messages: [
    InquiryMessage(
      id: 1,
      role: InquiryRole.seller,
      body: 'Salam, hələ satılırmı?',
      createdAt: null,
    ),
  ],
  read: true,
  canSend: true,
  awaitingYourReply: false,
  listingTitle: 'Toyota Camry 2026',
);

const _threadWithContact = InquiryThread(
  id: 7,
  role: InquiryRole.buyer,
  messages: [
    InquiryMessage(
      id: 1,
      role: InquiryRole.seller,
      body: 'Salam, hələ satılırmı?',
      createdAt: null,
    ),
  ],
  read: true,
  canSend: true,
  awaitingYourReply: false,
  contactName: 'Buyer Name',
  contactPhone: '+994501112233',
  listingId: 42,
  listingTitle: 'Toyota Camry 2026',
);

final class _FakePhoneDialer implements PhoneDialer {
  final List<String> calls = [];

  @override
  Future<bool> call(String phone) async {
    calls.add(phone);
    return true;
  }
}

final class _StallingRepository implements InquiriesRepository {
  _StallingRepository(this._pending);

  final Completer<Result<InquiryThread>> _pending;

  @override
  Future<Result<InquiryPage>> getInquiries({int page = 0, int size = 20}) =>
      throw UnimplementedError();

  @override
  Future<Result<InquiryThread>> getInquiry(int id) => _pending.future;

  @override
  Future<Result<InquiryThread>> sendMessage(
    int id,
    String message,
    String submissionKey,
  ) => throw UnimplementedError();

  @override
  Future<Result<InquiryThread>> createInquiry(int listingId, String message) =>
      throw UnimplementedError();

  @override
  Future<Result<InquiryThread>> markRead(int id) async =>
      const Success(_thread);

  @override
  Future<Result<int>> getUnreadCount() async => const Success(0);

  @override
  Future<Result<String>> createRealtimeTicket() async =>
      const Success('ticket');
}

final class _FakeRepository implements InquiriesRepository {
  _FakeRepository({required this.detail});

  final Result<InquiryThread> detail;

  @override
  Future<Result<InquiryPage>> getInquiries({int page = 0, int size = 20}) =>
      throw UnimplementedError();

  @override
  Future<Result<InquiryThread>> getInquiry(int id) async => detail;

  @override
  Future<Result<InquiryThread>> sendMessage(
    int id,
    String message,
    String submissionKey,
  ) => throw UnimplementedError();

  @override
  Future<Result<InquiryThread>> createInquiry(int listingId, String message) =>
      throw UnimplementedError();

  @override
  Future<Result<InquiryThread>> markRead(int id) async =>
      const Success(_thread);

  @override
  Future<Result<int>> getUnreadCount() async => const Success(0);

  @override
  Future<Result<String>> createRealtimeTicket() async =>
      const Success('ticket');
}
