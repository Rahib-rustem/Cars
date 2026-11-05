import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/core/config/app_environment.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/features/legal/application/legal_document_opener.dart';
import 'package:avtoline_mobile/src/features/legal/presentation/legal_providers.dart';
import 'package:avtoline_mobile/src/features/legal/presentation/legal_screen.dart';

void main() {
  testWidgets('legal disclosure renders at 320px and opens canonical policy', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(320, 700);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final opener = _FakeOpener();

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          appEnvironmentProvider.overrideWithValue(AppEnvironment.development),
          legalDocumentOpenerProvider.overrideWithValue(opener),
        ],
        child: MaterialApp(
          locale: const Locale('az'),
          theme: AppTheme.light(),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: const LegalScreen(),
        ),
      ),
    );

    expect(find.text('Mobil tətbiqdə məlumat istifadəsi'), findsOneWidget);
    expect(tester.takeException(), isNull);
    await tester.scrollUntilVisible(find.text('Məxfilik siyasəti'), 100);
    await tester.ensureVisible(find.text('Məxfilik siyasəti'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Məxfilik siyasəti'));
    await tester.pump();
    expect(opener.opened?.path, '/sehifeler/mexfilik');

    // the web footer's legal group also links the useful-legislation page
    await tester.scrollUntilVisible(find.text('Faydalı qanunlar'), 100);
    await tester.pumpAndSettle();
    await tester.tap(find.text('Faydalı qanunlar'));
    await tester.pump();
    expect(opener.opened?.path, '/sehifeler/qanunlar');
  });
}

final class _FakeOpener implements LegalDocumentOpener {
  Uri? opened;

  @override
  Future<bool> open(Uri uri) async {
    opened = uri;
    return true;
  }
}
