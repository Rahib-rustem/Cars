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
  GoRouter buildRouter() => GoRouter(
    initialLocation: '/a',
    routes: [
      StatefulShellRoute.indexedStack(
        builder: (context, state, shell) =>
            AppShell(navigationShell: shell, children: const [_A(), _B()]),
        branches: [
          StatefulShellBranch(
            routes: [GoRoute(path: '/a', builder: (_, _) => const _A())],
          ),
          StatefulShellBranch(
            routes: [GoRoute(path: '/b', builder: (_, _) => const _B())],
          ),
        ],
      ),
    ],
  );

  Future<void> pumpShell(WidgetTester tester, {required bool authenticated}) async {
    final session = SessionController(_Auth());
    if (authenticated) {
      session.authenticated(const AuthUser(id: 1, phone: '+994501234567'));
    }
    final router = buildRouter();
    await tester.pumpWidget(
      ProviderScope(
        overrides: [sessionControllerProvider.overrideWith((ref) => session)],
        child: MaterialApp.router(
          routerConfig: router,
          locale: const Locale('az'),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
        ),
      ),
    );
    await tester.pumpAndSettle();
  }

  testWidgets(
    'anonymous visitors see no bottom tab bar at all',
    (tester) async {
      await pumpShell(tester, authenticated: false);

      expect(find.byType(NavigationBar), findsNothing);
      expect(find.byType(_A), findsOneWidget);
    },
  );

  testWidgets(
    'a signed-in session shows the bottom tab bar and switches branches',
    (tester) async {
      await pumpShell(tester, authenticated: true);

      expect(find.byType(NavigationBar), findsOneWidget);
      expect(find.byType(_A), findsOneWidget);

      await tester.tap(find.byIcon(Icons.directions_car_outlined));
      await tester.pumpAndSettle();

      expect(find.byType(_B), findsOneWidget);
    },
  );
}

class _A extends StatelessWidget {
  const _A();
  @override
  Widget build(BuildContext context) =>
      const Scaffold(body: Center(child: Text('a')));
}

class _B extends StatelessWidget {
  const _B();
  @override
  Widget build(BuildContext context) =>
      const Scaffold(body: Center(child: Text('b')));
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
