import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/router/app_shell.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiries_repository.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/inquiries_providers.dart';

void main() {
  // Mirrors app_router.dart's 5-branch order: Home, Search, CreateListing,
  // Inquiries, Profile — plus a sixth, non-branch Menu destination that
  // opens MainDrawer. All six always shown, signed in or not (matches web's
  // BottomNav.tsx; Inquiries/Profile handle an anonymous visitor with their
  // own SignInRequiredView, same as web's middleware redirect).
  GoRouter buildRouter({required String initialLocation}) => GoRouter(
    initialLocation: initialLocation,
    routes: [
      StatefulShellRoute.indexedStack(
        builder: (context, state, shell) => AppShell(
          navigationShell: shell,
          children: const [
            _Home(),
            _Search(),
            _Create(),
            _Inquiries(),
            _Profile(),
          ],
        ),
        branches: [
          StatefulShellBranch(
            routes: [GoRoute(path: '/home', builder: (_, _) => const _Home())],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(path: '/search', builder: (_, _) => const _Search()),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(path: '/create', builder: (_, _) => const _Create()),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/inquiries',
                builder: (_, _) => const _Inquiries(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(path: '/profile', builder: (_, _) => const _Profile()),
            ],
          ),
        ],
      ),
    ],
  );

  Future<void> pumpShell(
    WidgetTester tester, {
    required bool authenticated,
    String initialLocation = '/home',
    int unreadCount = 0,
  }) async {
    final session = SessionController(_Auth());
    if (authenticated) {
      session.authenticated(const AuthUser(id: 1, phone: '+994501234567'));
    }
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          sessionControllerProvider.overrideWith((ref) => session),
          inquiriesRepositoryProvider.overrideWithValue(
            _FakeInquiriesRepository(unreadCount),
          ),
        ],
        child: MaterialApp.router(
          routerConfig: buildRouter(initialLocation: initialLocation),
          locale: const Locale('az'),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
        ),
      ),
    );
    await tester.pumpAndSettle();
  }

  testWidgets(
    'all five destinations show, with their labels, even for an anonymous '
    'session — matches web, which never hides Mesajlar/Kabinet either',
    (tester) async {
      await pumpShell(tester, authenticated: false);

      expect(find.text('Ana səhifə'), findsOneWidget);
      expect(find.text('Axtarış'), findsOneWidget);
      expect(find.text('Yeni elan'), findsOneWidget);
      expect(find.text('Mesajlar'), findsOneWidget);
      expect(find.text('Profil'), findsOneWidget);
      expect(find.text('Menyu'), findsOneWidget);
      expect(find.byIcon(Icons.search_outlined), findsOneWidget);
      // "Yeni elan" always renders the filled plus — an elevated brand-
      // colored circle, not a plain destination icon with an outline state.
      expect(find.byIcon(Icons.add_rounded), findsOneWidget);
      expect(find.byIcon(Icons.chat_bubble_outline), findsOneWidget);
      expect(find.byIcon(Icons.person_outline), findsOneWidget);
      expect(find.byIcon(Icons.menu), findsOneWidget);
    },
  );

  testWidgets(
    'tapping Menyu opens the drawer instead of switching branches — the '
    'current tab stays put',
    (tester) async {
      // Not pumpAndSettle: an anonymous session's default SessionStatus
      // (restoring, never advanced here — no session.restore() call) makes
      // MainDrawer show its skeleton tile, whose CircularProgressIndicator
      // is an indeterminate animation that never settles by design.
      await pumpShell(tester, authenticated: false);

      await tester.tap(find.byIcon(Icons.menu));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));

      // MainDrawer's own real content — proves the real drawer opened, not
      // some stand-in — while the Home tab underneath is untouched.
      expect(find.text('Salonlar'), findsOneWidget);
      expect(find.byType(_Home), findsOneWidget);
    },
  );

  testWidgets('tapping a tab switches to that branch, signed in or not', (
    tester,
  ) async {
    await pumpShell(tester, authenticated: false);

    await tester.tap(find.byIcon(Icons.search_outlined));
    await tester.pumpAndSettle();
    expect(find.byType(_Search), findsOneWidget);

    // Anonymous tap into a personal tab isn't blocked at the shell level —
    // the real Inquiries/Profile screens each show their own
    // SignInRequiredView, covered by their own widget tests.
    await tester.tap(find.byIcon(Icons.person_outline));
    await tester.pumpAndSettle();
    expect(find.byType(_Profile), findsOneWidget);
  });

  testWidgets('a signed-in session can reach every tab, Sorğular included', (
    tester,
  ) async {
    await pumpShell(tester, authenticated: true);

    await tester.tap(find.byIcon(Icons.chat_bubble_outline));
    await tester.pumpAndSettle();

    expect(find.byType(_Inquiries), findsOneWidget);
  });

  testWidgets(
    'the bar hides on scroll-down and reappears on scroll-up, matching web',
    (tester) async {
      await pumpShell(tester, authenticated: false);

      AnimatedSlide slide() => tester.widget(find.byType(AnimatedSlide));
      expect(slide().offset, Offset.zero);

      await tester.drag(find.byType(ListView), const Offset(0, -300));
      await tester.pumpAndSettle();

      expect(slide().offset, const Offset(0, 1));

      await tester.drag(find.byType(ListView), const Offset(0, 300));
      await tester.pumpAndSettle();

      expect(slide().offset, Offset.zero);
    },
  );

  testWidgets(
    'content always fills the full screen — the bar overlays it (extendBody)'
    ' instead of shrinking it, so hiding the bar reveals content that was '
    'already there rather than triggering a resize',
    (tester) async {
      await pumpShell(tester, authenticated: false);

      final fullHeight = tester.getSize(find.byType(IndexedStack)).height;
      expect(
        fullHeight,
        tester.view.physicalSize.height / tester.view.devicePixelRatio,
      );

      await tester.drag(find.byType(ListView), const Offset(0, -300));
      await tester.pumpAndSettle();

      // Same height either way — nothing about the content's own layout
      // changes as the bar slides away; only the bar's own position does.
      expect(tester.getSize(find.byType(IndexedStack)).height, fullHeight);

      await tester.drag(find.byType(ListView), const Offset(0, 300));
      await tester.pumpAndSettle();

      expect(tester.getSize(find.byType(IndexedStack)).height, fullHeight);
    },
  );
}

class _FakeInquiriesRepository implements InquiriesRepository {
  _FakeInquiriesRepository(this.unreadCount);

  final int unreadCount;

  @override
  Future<Result<int>> getUnreadCount() async => Success(unreadCount);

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
  Future<Result<InquiryThread>> createInquiry(int listingId, String message) =>
      throw UnimplementedError();

  @override
  Future<Result<InquiryThread>> markRead(int id) => throw UnimplementedError();

  @override
  Future<Result<String>> createRealtimeTicket() => throw UnimplementedError();
}

class _Home extends StatelessWidget {
  const _Home();
  @override
  Widget build(BuildContext context) => Scaffold(
    body: ListView.builder(
      itemCount: 50,
      itemBuilder: (context, index) => SizedBox(
        height: 80,
        child: Text(index == 0 ? 'home' : 'item $index'),
      ),
    ),
  );
}

class _Search extends StatelessWidget {
  const _Search();
  @override
  Widget build(BuildContext context) =>
      const Scaffold(body: Center(child: Text('search')));
}

class _Create extends StatelessWidget {
  const _Create();
  @override
  Widget build(BuildContext context) =>
      const Scaffold(body: Center(child: Text('create')));
}

class _Inquiries extends StatelessWidget {
  const _Inquiries();
  @override
  Widget build(BuildContext context) =>
      const Scaffold(body: Center(child: Text('inquiries')));
}

class _Profile extends StatelessWidget {
  const _Profile();
  @override
  Widget build(BuildContext context) =>
      const Scaffold(body: Center(child: Text('profile')));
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
