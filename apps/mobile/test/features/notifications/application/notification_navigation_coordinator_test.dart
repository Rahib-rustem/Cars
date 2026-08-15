import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/notifications/application/notification_navigation_coordinator.dart';
import 'package:avtoline_mobile/src/features/notifications/data/push_open_source.dart';

void main() {
  late SessionController session;
  late _Source source;
  late GoRouter router;
  late NotificationNavigationCoordinator coordinator;

  setUp(() {
    session = SessionController(_Auth());
    source = _Source();
    router = GoRouter(
      initialLocation: '/',
      routes: [
        GoRoute(path: '/', builder: (_, _) => const _Screen('home')),
        GoRoute(path: '/auth/otp', builder: (_, _) => const _Screen('otp')),
        GoRoute(
          path: '/catalog/:listingId',
          builder: (context, state) =>
              _Screen('catalog-${state.pathParameters['listingId']}'),
        ),
        GoRoute(
          path: '/inquiries/:inquiryId',
          builder: (context, state) =>
              _Screen('inquiry-${state.pathParameters['inquiryId']}'),
        ),
        GoRoute(
          path: '/listings',
          builder: (_, _) => const _Screen('listings'),
        ),
        GoRoute(path: '/profile', builder: (_, _) => const _Screen('profile')),
      ],
    );
    coordinator = NotificationNavigationCoordinator(
      source: source,
      router: router,
      session: session,
    );
  });

  Future<void> pumpRouter(WidgetTester tester) =>
      tester.pumpWidget(MaterialApp.router(routerConfig: router));

  String currentPath() =>
      router.routerDelegate.currentConfiguration.uri.toString();

  testWidgets(
    'anonymous-eligible listing push navigates directly without OTP',
    (tester) async {
      await pumpRouter(tester);
      await coordinator.start();
      source.emit({'category': 'CAR_APPROVED', 'carId': 42});
      await tester.pumpAndSettle();

      expect(currentPath(), '/catalog/42');
    },
  );

  testWidgets(
    'authenticated-only push routes through OTP then continues after login',
    (tester) async {
      await pumpRouter(tester);
      await coordinator.start();
      source.emit({'routeType': 'INQUIRY', 'resourceId': '5'});
      await tester.pumpAndSettle();

      // push() layers the OTP screen on the Navigator stack without changing
      // go_router's reported location, so assert on-screen content instead.
      expect(
        find.text('otp'),
        findsOneWidget,
        reason: 'blocked until authenticated',
      );

      session.authenticated(const AuthUser(id: 1, phone: '+994501234567'));
      router.pop();
      await tester.pumpAndSettle();

      expect(currentPath(), '/inquiries/5');
    },
  );

  testWidgets(
    'abandoning the OTP screen without authenticating does not reach the destination',
    (tester) async {
      await pumpRouter(tester);
      await coordinator.start();
      source.emit({'routeType': 'INQUIRY', 'resourceId': '5'});
      await tester.pumpAndSettle();

      router.pop();
      await tester.pumpAndSettle();

      expect(
        find.text('otp'),
        findsNothing,
        reason: 'popped back off the stack',
      );
      expect(find.text('inquiry-5'), findsNothing);
      expect(currentPath(), '/');
    },
  );

  testWidgets('an unresolvable payload does not navigate', (tester) async {
    await pumpRouter(tester);
    await coordinator.start();
    source.emit({'unrelated': 'value'});
    await tester.pumpAndSettle();

    expect(currentPath(), '/');
  });

  testWidgets('the initial (cold-start) message is handled on start', (
    tester,
  ) async {
    source.initial = {'category': 'CAR_APPROVED', 'carId': 7};
    await pumpRouter(tester);
    await coordinator.start();
    await tester.pumpAndSettle();

    expect(currentPath(), '/catalog/7');
  });
}

class _Screen extends StatelessWidget {
  const _Screen(this.label);
  final String label;

  @override
  Widget build(BuildContext context) => Scaffold(body: Text(label));
}

final class _Source implements PushOpenSource {
  Map<String, dynamic>? initial;
  final _controller = StreamController<Map<String, dynamic>>.broadcast();

  void emit(Map<String, dynamic> data) => _controller.add(data);

  @override
  Future<Map<String, dynamic>?> initialData() async => initial;

  @override
  Stream<Map<String, dynamic>> get opened => _controller.stream;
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
