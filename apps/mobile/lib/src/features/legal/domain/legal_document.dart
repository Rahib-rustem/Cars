enum LegalDocument { terms, privacy, cookies, law, listingRules }

/// The site's canonical page at [path] in the app's language — the same
/// `/ru`, `/en` prefix the web footer's links carry (`withLocale`).
Uri sitePageUri(Uri siteUri, String path, String languageCode) {
  final localePrefix = switch (languageCode) {
    'ru' => '/ru',
    'en' => '/en',
    _ => '',
  };
  return siteUri.replace(
    path: '$localePrefix$path',
    query: null,
    fragment: null,
  );
}

final class LegalDocumentLinks {
  const LegalDocumentLinks(this._siteUri);

  final Uri _siteUri;

  Uri uriFor(LegalDocument document, String languageCode) {
    final path = switch (document) {
      LegalDocument.terms => '/sehifeler/istifade-shertleri',
      LegalDocument.privacy => '/sehifeler/mexfilik',
      LegalDocument.cookies => '/huquqi/kukiler',
      LegalDocument.law => '/sehifeler/qanunlar',
      LegalDocument.listingRules => '/sehifeler/qaydalar',
    };
    return sitePageUri(_siteUri, path, languageCode);
  }
}
