import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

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
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiries_repository.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/inquiries_providers.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/inquiries_screen.dart';

void main() {
  Future<void> pumpScreen(
    WidgetTester tester,
    InquiriesRepository repository,
  ) async {
    final session = SessionController(_Auth())
      ..authenticated(const AuthUser(id: 1, phone: '+994501234567'));
    final router = GoRouter(
      initialLocation: '/',
      routes: [
        GoRoute(path: '/', builder: (_, _) => const InquiriesScreen()),
        GoRoute(
          path: '/inquiries/:inquiryId',
          builder: (context, _) => Scaffold(
            body: Column(
              children: [
                const Text('detail-stub'),
                TextButton(
                  onPressed: () => Navigator.of(context).pop(),
                  child: const Text('back'),
                ),
              ],
            ),
          ),
        ),
        GoRoute(
          path: '/auth/otp',
          builder: (_, _) => const Scaffold(body: Text('otp-stub')),
        ),
      ],
    );
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          sessionControllerProvider.overrideWith((ref) => session),
          inquiriesRepositoryProvider.overrideWithValue(repository),
          appEnvironmentProvider.overrideWithValue(AppEnvironment.development),
        ],
        child: MaterialApp.router(
          routerConfig: router,
          theme: AppTheme.light(),
          locale: const Locale('az'),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
        ),
      ),
    );
  }

  testWidgets('shows a shimmer skeleton while loading', (tester) async {
    final repository = _FakeInquiriesRepository(
      Completer<Result<InquiryPage>>().future,
    );
    await pumpScreen(tester, repository);
    await tester.pump();

    expect(find.byType(ListView), findsOneWidget);
    expect(find.byType(CircularProgressIndicator), findsNothing);
  });

  testWidgets(
    'shows an empty state, not a bare "no data" text, when there are no '
    'threads',
    (tester) async {
      final repository = _FakeInquiriesRepository(
        Future.value(
          const Success(
            InquiryPage(items: [], page: 0, hasNextPage: false, totalItems: 0),
          ),
        ),
      );
      await pumpScreen(tester, repository);
      await tester.pumpAndSettle();

      expect(find.text('Hələ mesajınız yoxdur'), findsOneWidget);
    },
  );

  testWidgets('shows an error state with retry on failure', (tester) async {
    final repository = _FakeInquiriesRepository(
      Future.value(const Failure(NetworkFailure())),
    );
    await pumpScreen(tester, repository);
    await tester.pumpAndSettle();

    expect(find.text('İnternet bağlantısı yoxdur'), findsOneWidget);
  });

  testWidgets(
    'a non-network failure shows a dedicated "messages" error, not the '
    'unrelated catalog listings error copy',
    (tester) async {
      final repository = _FakeInquiriesRepository(
        Future.value(const Failure(UnexpectedFailure())),
      );
      await pumpScreen(tester, repository);
      await tester.pumpAndSettle();

      expect(find.text('Mesajları yükləmək mümkün olmadı'), findsOneWidget);
      expect(find.text('Elanları yükləmək mümkün olmadı'), findsNothing);
    },
  );

  testWidgets(
    'renders threads and navigates to the thread on tap',
    (tester) async {
      const thread = InquiryThread(
        id: 7,
        role: InquiryRole.buyer,
        messages: [],
        read: false,
        canSend: true,
        awaitingYourReply: true,
        contactName: 'Elvin',
        listingTitle: 'Toyota Camry 2026',
        preview: 'Salam',
      );
      final repository = _FakeInquiriesRepository(
        Future.value(
          const Success(
            InquiryPage(
              items: [thread],
              page: 0,
              hasNextPage: false,
              totalItems: 1,
            ),
          ),
        ),
      );
      await pumpScreen(tester, repository);
      await tester.pumpAndSettle();

      expect(find.text('Elvin'), findsOneWidget);

      await tester.tap(find.text('Elvin'));
      await tester.pumpAndSettle();

      expect(find.text('detail-stub'), findsOneWidget);
    },
  );

  testWidgets(
    'an unread thread stops showing bold + a dot once the user returns '
    'from reading it — previously the list kept the stale unread look '
    'after popping back from the detail screen',
    (tester) async {
      const thread = InquiryThread(
        id: 7,
        role: InquiryRole.buyer,
        messages: [],
        read: false,
        canSend: true,
        awaitingYourReply: true,
        contactName: 'Elvin',
        listingTitle: 'Toyota Camry 2026',
        preview: 'Salam',
      );
      final repository = _FakeInquiriesRepository(
        Future.value(
          const Success(
            InquiryPage(
              items: [thread],
              page: 0,
              hasNextPage: false,
              totalItems: 1,
            ),
          ),
        ),
      );
      await pumpScreen(tester, repository);
      await tester.pumpAndSettle();

      expect(find.byIcon(Icons.circle), findsOneWidget);

      await tester.tap(find.text('Elvin'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('back'));
      await tester.pumpAndSettle();

      expect(find.byIcon(Icons.circle), findsNothing);
    },
  );
}

final class _FakeInquiriesRepository implements InquiriesRepository {
  _FakeInquiriesRepository(this._page);

  final Future<Result<InquiryPage>> _page;

  @override
  Future<Result<InquiryPage>> getInquiries({int page = 0, int size = 20}) =>
      _page;

  @override
  Future<Result<InquiryThread>> getInquiry(int id) async =>
      throw UnimplementedError();

  @override
  Future<Result<InquiryThread>> sendMessage(
    int id,
    String message,
    String submissionKey,
  ) async => throw UnimplementedError();

  @override
  Future<Result<InquiryThread>> createInquiry(int listingId, String message) =>
      throw UnimplementedError();

  @override
  Future<Result<InquiryThread>> markRead(int id) async =>
      throw UnimplementedError();

  @override
  Future<Result<int>> getUnreadCount() async => const Success(0);

  @override
  Future<Result<String>> createRealtimeTicket() async =>
      const Success('ticket');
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
      const Success(AuthUser(id: 1, phone: '+994501234567'));
  @override
  Future<Result<AuthUser>> verifyOtp({
    required String phone,
    required String code,
  }) async => const Success(AuthUser(id: 1, phone: '+994501234567'));
}
