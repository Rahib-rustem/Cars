enum LegalDocument { terms, privacy, cookies, listingRules }

final class LegalDocumentLinks {
  const LegalDocumentLinks(this._siteUri);

  final Uri _siteUri;

  Uri uriFor(LegalDocument document, String languageCode) {
    final path = switch (document) {
      LegalDocument.terms => '/sehifeler/istifade-shertleri',
      LegalDocument.privacy => '/sehifeler/mexfilik',
      LegalDocument.cookies => '/huquqi/kukiler',
      LegalDocument.listingRules => '/sehifeler/qaydalar',
    };
    final localePrefix = switch (languageCode) {
      'ru' => '/ru',
      'en' => '/en',
      _ => '',
    };
    return _siteUri.replace(
      path: '$localePrefix$path',
      query: null,
      fragment: null,
    );
  }
}
