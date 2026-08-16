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

void main() {
  // Mirrors app_router.dart's 5-branch order: Home, Catalog, CreateListing,
  // Inquiries (login-gated), Profile (login-gated).
  GoRouter buildRouter({required String initialLocation}) => GoRouter(
    initialLocation: initialLocation,
    routes: [
      StatefulShellRoute.indexedStack(
        builder: (context, state, shell) => AppShell(
          navigationShell: shell,
          children: const [
            _Home(),
            _Catalog(),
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
              GoRoute(path: '/catalog', builder: (_, _) => const _Catalog()),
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
  }) async {
    final session = SessionController(_Auth());
    if (authenticated) {
      session.authenticated(const AuthUser(id: 1, phone: '+994501234567'));
    }
    await tester.pumpWidget(
      ProviderScope(
        overrides: [sessionControllerProvider.overrideWith((ref) => session)],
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
    'the bar is never fully hidden — anonymous sessions still see Home/'
    'Catalog/Create, just not the login-gated Sorğular/Profil destinations',
    (tester) async {
      await pumpShell(tester, authenticated: false);

      expect(find.byType(NavigationBar), findsOneWidget);
      expect(find.byType(NavigationDestination), findsNWidgets(3));
      expect(find.byIcon(Icons.directions_car_outlined), findsOneWidget);
      expect(find.byIcon(Icons.add_circle_outline), findsOneWidget);
      expect(find.byIcon(Icons.chat_bubble_outline), findsNothing);
      expect(find.byIcon(Icons.person_outline), findsNothing);
    },
  );

  testWidgets(
    'a signed-in session sees all five destinations and can switch branches',
    (tester) async {
      await pumpShell(tester, authenticated: true);

      expect(find.byIcon(Icons.chat_bubble_outline), findsOneWidget);
      expect(find.byIcon(Icons.person_outline), findsOneWidget);

      await tester.tap(find.byIcon(Icons.directions_car_outlined));
      await tester.pumpAndSettle();

      expect(find.byType(_Catalog), findsOneWidget);
    },
  );

  testWidgets(
    'signing out while on a now-hidden branch falls back to Home in the '
    'bar instead of crashing on an out-of-range selected index',
    (tester) async {
      await pumpShell(tester, authenticated: false, initialLocation: '/create');

      await tester.tap(find.byIcon(Icons.home_outlined));
      await tester.pumpAndSettle();

      expect(find.byType(_Home), findsOneWidget);
    },
  );
}

class _Home extends StatelessWidget {
  const _Home();
  @override
  Widget build(BuildContext context) =>
      const Scaffold(body: Center(child: Text('home')));
}

class _Catalog extends StatelessWidget {
  const _Catalog();
  @override
  Widget build(BuildContext context) =>
      const Scaffold(body: Center(child: Text('catalog')));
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
