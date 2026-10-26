import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/help/domain/help_page.dart';
import 'package:avtoline_mobile/src/features/legal/domain/legal_document.dart';

/// The app's help + legal links are the web footer's links (FooterChrome.tsx).
/// Read straight from the web source, so a footer change that the app misses
/// fails here instead of shipping two different link sets.
void main() {
  final site = Uri.parse('https://avtoline.az');
  final helpLinks = HelpPageLinks(site);
  final legalLinks = LegalDocumentLinks(site);

  Set<String> webFooterPaths() {
    final footer = File(
      '../public/src/shared/components/layouts/FooterChrome.tsx',
    ).readAsStringSync();
    final paths = File('../../packages/shared/src/seo/paths.ts')
        .readAsStringSync();
    final constants = {
      for (final m in RegExp(
        r"export const (PATH_\w+) = '([^']+)'",
      ).allMatches(paths))
        m.group(1)!: m.group(2)!,
    };
    return {
      for (final m in RegExp(
        r"href: (?:'([^']+)'|(PATH_\w+))",
      ).allMatches(footer))
        m.group(1) ?? constants[m.group(2)]!,
    };
  }

  test('every web footer link is in the app — help, legal or a native screen', () {
    final app = {
      for (final page in HelpPage.values) helpLinks.uriFor(page, 'az').path,
      for (final doc in LegalDocument.values) legalLinks.uriFor(doc, 'az').path,
      // native screens: dealer directory and the business application
      '/avtosalonlar',
      '/avtosalonlar/qosul',
    };
    final web = webFooterPaths();
    expect(web, isNotEmpty);
    expect(web.difference(app), isEmpty, reason: 'footer links missing in the app');
  });

  test('help groups list every help page exactly once', () {
    final listed = helpGroups.values.expand((pages) => pages).toList();
    expect(listed.toSet(), HelpPage.values.toSet());
    expect(listed, hasLength(HelpPage.values.length));
  });

  test('pages open in the app language like the web footer (withLocale)', () {
    expect(
      helpLinks.uriFor(HelpPage.faq, 'az').toString(),
      'https://avtoline.az/komek/tez-tez-verilen-suallar',
    );
    expect(
      helpLinks.uriFor(HelpPage.about, 'ru').toString(),
      'https://avtoline.az/ru/haqqimizda',
    );
    expect(
      helpLinks.uriFor(HelpPage.customsCalculator, 'en').toString(),
      'https://avtoline.az/en/sehifeler/gomruk-kalkulyatoru',
    );
    expect(
      legalLinks.uriFor(LegalDocument.law, 'az').toString(),
      'https://avtoline.az/sehifeler/qanunlar',
    );
  });
}
