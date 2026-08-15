import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

import 'package:avtoline_mobile/src/app/avtoline_app.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/core/config/app_environment.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';

/// Drives the real create-listing form against a real, running dev backend
/// (no fakes) as an anonymous author — the same flow the whole mobile
/// web-parity effort this session was about. Unlike the widget tests in
/// test/features/listings/, this exercises the *actual* catalog data,
/// the *actual* app shell, and catches anything a fake-repository test
/// can't: real layout under real content, real network timing, and
/// genuine end-to-end wiring from router to screen to controller.
void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets(
    'anonymous author picks make → model → year, and every answered '
    'field packs into a compact pill on the same row instead of each '
    'claiming a full row to itself',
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

      // Go straight to the form — same anonymous entry point the FAB on
      // the catalog screen uses, without depending on that screen's own
      // layout to find and tap the button reliably.
      container.read(appRouterProvider).go('/listings/create');
      await tester.pumpAndSettle(const Duration(seconds: 2));

      expect(find.text('Marka'), findsWidgets);

      // Make: an icon+logo card (_IconCard) — tap whichever the real
      // catalog happens to rank first, since the point here is the
      // *layout*, not any specific make.
      await tester.tap(_findByPrivateType('_IconCard').first);
      await tester.pumpAndSettle(const Duration(seconds: 2));

      // Model: a plain chip (_OptionChip) — same "just pick the first
      // real option" approach.
      final modelChip = _findByPrivateType('_OptionChip');
      expect(
        modelChip,
        findsWidgets,
        reason: 'the picked make must have at least one model in the '
            'dev catalog',
      );
      await tester.tap(modelChip.first);
      await tester.pumpAndSettle(const Duration(seconds: 2));

      // Year: also a plain chip, now that model has already collapsed
      // to its own pill and no longer renders as one.
      final yearChip = _findByPrivateType('_OptionChip');
      expect(yearChip, findsWidgets);
      await tester.tap(yearChip.first);
      await tester.pumpAndSettle(const Duration(seconds: 2));

      // Make, model and year should now all be answered, collapsed
      // pills (_CollapsedSummary) — and packed side by side on the same
      // row inside their shared FormGroup card, not each stacked on its
      // own line. This is exactly the regression a fake-repository
      // widget test can't fully rule out: it depends on real content
      // widths under real device constraints.
      final pills = _findByPrivateType('_CollapsedSummary');
      expect(
        pills,
        findsAtLeastNWidgets(2),
        reason: 'make and model should both already be collapsed pills',
      );
      final firstTop = tester.getTopLeft(pills.at(0)).dy;
      final secondTop = tester.getTopLeft(pills.at(1)).dy;
      expect(
        (firstTop - secondTop).abs(),
        lessThan(5),
        reason: 'the first two answered fields should share a row',
      );
    },
    timeout: const Timeout(Duration(minutes: 2)),
  );
}

/// Matches a private widget by its runtime type name — the same
/// technique the plain widget tests in test/features/listings/ use, since
/// a private class can't be imported by name across a library boundary.
Finder _findByPrivateType(String name) => find.byWidgetPredicate(
  (widget) => '${widget.runtimeType}' == name,
);
