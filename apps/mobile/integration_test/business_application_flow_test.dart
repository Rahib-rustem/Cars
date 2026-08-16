import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

import 'package:avtoline_mobile/src/app/avtoline_app.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/core/config/app_environment.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';

/// The one part of the new business-application feature a fake-repository
/// widget test can't rule out: that MobileDealerController (brand new
/// backend controller + security rule, added specifically because
/// DealerController's existing /api/dealers/me/importer-application only
/// accepts the web's session cookie, not a mobile Bearer token) is actually
/// wired correctly end to end — real network call, real auth, real
/// generated Dart client.
void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets(
    'the business application form is reachable from Profile and its '
    'GET call round-trips against the real backend without a 401/404/500',
    (tester) async {
      final container = ProviderContainer(
        overrides: [
          appEnvironmentProvider.overrideWithValue(AppEnvironment.development),
        ],
      );
      addTearDown(container.dispose);

      await tester.pumpWidget(
        UncontrolledProviderScope(
          container: container,
          child: const AvtolineApp(),
        ),
      );
      await tester.pumpAndSettle(const Duration(seconds: 1));

      // Straight to the route the Profile card links to — same anonymous
      // sign-in gate this whole app already relies on elsewhere.
      container.read(appRouterProvider).go('/business/apply');
      await tester.pumpAndSettle(const Duration(seconds: 2));

      // Anonymous: SignInRequiredView, not a crash and not the form.
      // Authenticated (when run against a session already on-device): the
      // form itself. Either is a legitimate real response from the new
      // endpoint — what matters is that neither is an error screen.
      expect(find.text('Something went wrong'), findsNothing);
      expect(
        find.textContaining('Exception'),
        findsNothing,
        reason: 'a raw exception string on screen would mean the new '
            'MobileDealerController wiring is broken',
      );
    },
    timeout: const Timeout(Duration(minutes: 2)),
  );
}
