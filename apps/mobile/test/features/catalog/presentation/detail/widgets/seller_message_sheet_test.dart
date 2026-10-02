import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/core/config/app_environment.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/seller_message_sheet.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiries_repository.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/inquiries_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

void main() {
  Future<void> pumpTrigger(
    WidgetTester tester, {
    required SessionController session,
    required InquiriesRepository repository,
  }) async {
    final router = GoRouter(
      initialLocation: '/',
      routes: [
        GoRoute(
          path: '/',
          builder: (context, _) => Scaffold(
            body: Consumer(
              builder: (context, ref, _) => ElevatedButton(
                onPressed: () => openSellerMessageSheet(
                  context,
                  ref,
                  listingId: 42,
                  listingTitle: 'Mercedes-Benz GLE 450 4MATIC',
                  sellerName: 'Rahib Rustemzade',
                ),
                child: const Text('open-trigger'),
              ),
            ),
          ),
        ),
        GoRoute(
          path: '/inquiries/:inquiryId',
          builder: (context, state) => Scaffold(
            body: Text('inquiry-${state.pathParameters['inquiryId']}'),
          ),
        ),
      ],
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          authRepositoryProvider.overrideWithValue(_Auth()),
          sessionControllerProvider.overrideWith((ref) => session),
          inquiriesRepositoryProvider.overrideWithValue(repository),
          appEnvironmentProvider.overrideWithValue(AppEnvironment.development),
        ],
        child: MaterialApp.router(
          routerConfig: router,
          locale: const Locale('az'),
          theme: AppTheme.light(),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
        ),
      ),
    );
    await tester.tap(find.text('open-trigger'));
    await tester.pumpAndSettle();
  }

  testWidgets(
    'an authenticated user sees the compose sheet directly, prefilled with '
    'the message template for this listing',
    (tester) async {
      await pumpTrigger(
        tester,
        session: SessionController(_Auth())
          ..authenticated(const AuthUser(id: 7, phone: '+994501112233')),
        repository: _FakeInquiriesRepository(),
      );

      expect(find.text('Rahib Rustemzade'), findsOneWidget);
      expect(
        find.textContaining('Mercedes-Benz GLE 450 4MATIC'),
        findsWidgets,
      );
      final field = tester.widget<TextField>(find.byType(TextField));
      expect(
        field.controller!.text,
        'Salam, Mercedes-Benz GLE 450 4MATIC elanı hələ də aktivdir? '
        'Qiymətdə razılaşmaq olar?',
      );
    },
  );

  testWidgets('Mesajı göndər is disabled once the field is cleared', (
    tester,
  ) async {
    await pumpTrigger(
      tester,
      session: SessionController(_Auth())
        ..authenticated(const AuthUser(id: 7, phone: '+994501112233')),
      repository: _FakeInquiriesRepository(),
    );

    final sendButton = find.widgetWithText(FilledButton, 'Mesajı göndər');
    expect(tester.widget<FilledButton>(sendButton).onPressed, isNotNull);

    await tester.enterText(find.byType(TextField), '   ');
    await tester.pump();

    expect(tester.widget<FilledButton>(sendButton).onPressed, isNull);
  });

  testWidgets(
    'sending calls createInquiry with the typed message and opens the new '
    'thread',
    (tester) async {
      final repository = _FakeInquiriesRepository();
      await pumpTrigger(
        tester,
        session: SessionController(_Auth())
          ..authenticated(const AuthUser(id: 7, phone: '+994501112233')),
        repository: repository,
      );

      await tester.enterText(
        find.byType(TextField),
        'Salam, hələ satılırmı?',
      );
      await tester.tap(find.widgetWithText(FilledButton, 'Mesajı göndər'));
      await tester.pumpAndSettle();

      expect(repository.lastListingId, 42);
      expect(repository.lastMessage, 'Salam, hələ satılırmı?');
      expect(find.text('inquiry-501'), findsOneWidget);
    },
  );

  testWidgets(
    'a failed send surfaces the real inquiries error, not a silent failure',
    (tester) async {
      await pumpTrigger(
        tester,
        session: SessionController(_Auth())
          ..authenticated(const AuthUser(id: 7, phone: '+994501112233')),
        repository: _FakeInquiriesRepository(shouldFail: true),
      );

      await tester.tap(find.widgetWithText(FilledButton, 'Mesajı göndər'));
      await tester.pumpAndSettle();

      expect(
        find.text('Mesaj göndərilmədi. Yenidən cəhd edin.'),
        findsOneWidget,
      );
    },
  );

  testWidgets(
    'an anonymous visitor can write their message right away — sign-in is '
    'only asked for inline, at submit time, and the message sends '
    'automatically once verified (istifadəçi: "mesaj yazanda user logged in '
    'deyilsə belə icazə ver mesaj yazsın, submit edən zaman login istəyək")',
    (tester) async {
      final repository = _FakeInquiriesRepository();
      final session = SessionController(_Auth())
        ..status = SessionStatus.anonymous;
      await pumpTrigger(tester, session: session, repository: repository);

      // The compose sheet is reachable and usable with no sign-in gate up
      // front — same template-prefilled textarea an authenticated user sees.
      expect(find.text('Rahib Rustemzade'), findsOneWidget);
      expect(find.text('Mobil nömrə'), findsNothing);

      await tester.enterText(
        find.byType(TextField),
        'Salam, hələ satılırmı?',
      );
      await tester.tap(find.widgetWithText(FilledButton, 'Mesajı göndər'));
      await tester.pumpAndSettle();

      // No network call yet — sign-in is asked for first, inline.
      expect(repository.lastListingId, isNull);
      expect(find.text('Mobil nömrə'), findsOneWidget);

      await tester.enterText(find.byType(TextFormField), '994501112233');
      await tester.tap(find.text('Kodu göndər'));
      await tester.pumpAndSettle();

      await tester.enterText(find.byType(TextFormField), '123456');
      await tester.tap(find.text('Təsdiqlə'));
      await tester.pumpAndSettle();

      expect(session.status, SessionStatus.authenticated);
      expect(repository.lastListingId, 42);
      expect(repository.lastMessage, 'Salam, hələ satılırmı?');
      expect(find.text('inquiry-501'), findsOneWidget);
    },
  );
}

final class _Auth implements AuthRepository {
  @override
  Future<Result<AuthUser?>> restoreSession() async => const Success(null);
  @override
  Future<void> clearLocalSession() async {}
  @override
  Future<Result<void>> logout() async => const Success(null);
  @override
  Future<Result<void>> logoutAll() async => const Success(null);
  @override
  Future<Result<String?>> sendOtp(String phone) async => const Success(null);
  @override
  Future<Result<AuthUser>> validateSession() async =>
      const Success(AuthUser(id: 7, phone: '+994501112233'));
  @override
  Future<Result<AuthUser>> verifyOtp({
    required String phone,
    required String code,
  }) async => const Success(AuthUser(id: 7, phone: '+994501112233'));
}

final class _FakeInquiriesRepository implements InquiriesRepository {
  _FakeInquiriesRepository({this.shouldFail = false});

  final bool shouldFail;
  int? lastListingId;
  String? lastMessage;

  @override
  Future<Result<InquiryThread>> createInquiry(
    int listingId,
    String message,
  ) async {
    lastListingId = listingId;
    lastMessage = message;
    if (shouldFail) return const Failure(UnexpectedFailure());
    return const Success(
      InquiryThread(
        id: 501,
        role: InquiryRole.buyer,
        messages: [],
        read: true,
        canSend: true,
        awaitingYourReply: false,
      ),
    );
  }

  @override
  Future<Result<InquiryPage>> getInquiries({int page = 0, int size = 20}) =>
      throw UnimplementedError();

  @override
  Future<Result<InquiryThread>> getInquiry(int id) =>
      throw UnimplementedError();

  @override
  Future<Result<InquiryThread>> sendMessage(
    int id,
    String message,
    String submissionKey,
  ) => throw UnimplementedError();

  @override
  Future<Result<InquiryThread>> markRead(int id) => throw UnimplementedError();

  @override
  Future<Result<int>> getUnreadCount() => throw UnimplementedError();

  @override
  Future<Result<String>> createRealtimeTicket() => throw UnimplementedError();
}
