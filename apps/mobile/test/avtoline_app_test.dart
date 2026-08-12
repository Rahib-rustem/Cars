import 'package:avtoline_mobile/src/app/avtoline_app.dart';
import 'package:avtoline_mobile/src/core/config/app_environment.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

void main() {
  testWidgets(
    'renders the branded shell without exposing environment details',
    (tester) async {
      tester.platformDispatcher.localesTestValue = const [Locale('az')];
      addTearDown(tester.platformDispatcher.clearLocalesTestValue);
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            appEnvironmentProvider.overrideWithValue(
              AppEnvironment.development,
            ),
          ],
          child: const AvtolineApp(),
        ),
      );

      expect(find.text('Avtoline'), findsOneWidget);
      expect(find.text('Avtomobil dünyası bir ünvanda'), findsOneWidget);
      expect(find.textContaining('localhost'), findsNothing);
      expect(find.textContaining('/api/'), findsNothing);
    },
  );

  for (final entry in const {
    'az': 'Elanlara bax',
    'ru': 'Смотреть объявления',
    'en': 'Browse listings',
  }.entries) {
    testWidgets('renders ${entry.key} localization with feature parity', (
      tester,
    ) async {
      tester.platformDispatcher.localesTestValue = [Locale(entry.key)];
      addTearDown(tester.platformDispatcher.clearLocalesTestValue);

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            appEnvironmentProvider.overrideWithValue(AppEnvironment.production),
          ],
          child: const AvtolineApp(),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text(entry.value), findsOneWidget);
    });
  }
}
