import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/core/config/app_environment.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/features/help/domain/help_page.dart';
import 'package:avtoline_mobile/src/features/help/presentation/help_screen.dart';
import 'package:avtoline_mobile/src/features/legal/application/legal_document_opener.dart';
import 'package:avtoline_mobile/src/features/legal/presentation/legal_providers.dart';

Future<_FakeOpener> _pump(
  WidgetTester tester, {
  String locale = 'az',
  bool opens = true,
}) async {
  tester.view.physicalSize = const Size(320, 1400);
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.resetPhysicalSize);
  addTearDown(tester.view.resetDevicePixelRatio);
  final opener = _FakeOpener(opens);
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        appEnvironmentProvider.overrideWithValue(AppEnvironment.development),
        legalDocumentOpenerProvider.overrideWithValue(opener),
      ],
      child: MaterialApp(
        locale: Locale(locale),
        theme: AppTheme.light(),
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        home: const HelpScreen(),
      ),
    ),
  );
  return opener;
}

void main() {
  testWidgets('shows the web footer groups with their links, 320px wide', (
    tester,
  ) async {
    await _pump(tester);

    for (final group in ['Kömək', 'Şirkət', 'Avtosalon']) {
      expect(find.text(group), findsWidgets);
    }
    for (final label in [
      'Tez-tez verilən suallar',
      'Alıcı təhlükəsizliyi',
      'Qaydalar',
      'Gömrük kalkulyatoru',
      'Haqqımızda',
      'Əlaqə',
      'Bloq',
      'Xarici resurslar',
      'Avtosalonlar üçün',
    ]) {
      expect(find.text(label), findsOneWidget, reason: label);
    }
    expect(find.byType(ListTile), findsNWidgets(HelpPage.values.length));
    expect(tester.takeException(), isNull);
  });

  testWidgets('a row opens the site page in the app language', (tester) async {
    final opener = await _pump(tester, locale: 'ru');

    await tester.tap(find.byKey(const Key('help-faq')));
    await tester.pump();

    expect(opener.opened?.path, '/ru/komek/tez-tez-verilen-suallar');
  });

  testWidgets('says so when the browser cannot open the page', (tester) async {
    await _pump(tester, opens: false);

    await tester.tap(find.byKey(const Key('help-contact')));
    await tester.pump();

    expect(find.text('Sənədi brauzerdə açmaq mümkün olmadı.'), findsOneWidget);
  });
}

final class _FakeOpener implements LegalDocumentOpener {
  _FakeOpener(this._opens);

  final bool _opens;
  Uri? opened;

  @override
  Future<bool> open(Uri uri) async {
    opened = uri;
    return _opens;
  }
}
