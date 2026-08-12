import 'package:avtoline_mobile/src/app/avtoline_app.dart';
import 'package:avtoline_mobile/src/core/config/app_environment.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('application launches without exposing API configuration', (
    tester,
  ) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          appEnvironmentProvider.overrideWithValue(AppEnvironment.development),
        ],
        child: const AvtolineApp(),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.textContaining('Avtoline'), findsWidgets);
    expect(find.textContaining('10.0.2.2'), findsNothing);
    expect(find.textContaining('/api/mobile/v1'), findsNothing);
  });
}
