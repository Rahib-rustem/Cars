import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/legal/domain/legal_document.dart';

void main() {
  final links = LegalDocumentLinks(Uri.parse('https://avtoline.az'));

  test('builds canonical localized legal URLs', () {
    expect(
      links.uriFor(LegalDocument.terms, 'az').toString(),
      'https://avtoline.az/sehifeler/istifade-shertleri',
    );
    expect(
      links.uriFor(LegalDocument.privacy, 'ru').toString(),
      'https://avtoline.az/ru/sehifeler/mexfilik',
    );
    expect(
      links.uriFor(LegalDocument.cookies, 'en').toString(),
      'https://avtoline.az/en/huquqi/kukiler',
    );
  });

  test('falls back to the canonical AZ path for unsupported locales', () {
    expect(
      links.uriFor(LegalDocument.privacy, 'tr').path,
      '/sehifeler/mexfilik',
    );
  });
}
