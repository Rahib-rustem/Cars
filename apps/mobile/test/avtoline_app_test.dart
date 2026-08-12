import 'package:avtoline_mobile/src/app/avtoline_app.dart';
import 'package:avtoline_mobile/src/core/config/app_environment.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

void main() {
  testWidgets(
    'renders the branded shell without exposing environment details',
    (tester) async {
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

      expect(find.text('Avtoline'), findsNWidgets(2));
      expect(find.textContaining('localhost'), findsNothing);
      expect(find.textContaining('/api/'), findsNothing);
    },
  );
}
