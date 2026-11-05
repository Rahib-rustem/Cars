import 'package:avtoline_mobile/src/features/legal/domain/legal_document.dart';

/// The web footer's company / help / showroom links (FooterChrome.tsx
/// FOOTER_GROUPS) — the app opens the same canonical pages, so the content is
/// written and kept up to date in one place. The legal group lives on the
/// legal screen; showrooms and "join as a showroom" are native screens.
enum HelpPage {
  about,
  contact,
  blog,
  resources,
  faq,
  safety,
  postingRules,
  customsCalculator,
  dealersHelp,
}

enum HelpGroup { help, company, showroom }

/// Display order per group, as on the web footer.
const helpGroups = <HelpGroup, List<HelpPage>>{
  HelpGroup.help: [
    HelpPage.faq,
    HelpPage.safety,
    HelpPage.postingRules,
    HelpPage.customsCalculator,
  ],
  HelpGroup.company: [
    HelpPage.about,
    HelpPage.contact,
    HelpPage.blog,
    HelpPage.resources,
  ],
  HelpGroup.showroom: [HelpPage.dealersHelp],
};

final class HelpPageLinks {
  const HelpPageLinks(this._siteUri);

  final Uri _siteUri;

  Uri uriFor(HelpPage page, String languageCode) {
    final path = switch (page) {
      HelpPage.about => '/haqqimizda',
      HelpPage.contact => '/elaqe',
      HelpPage.blog => '/bloq',
      HelpPage.resources => '/sehifeler/resurslar',
      HelpPage.faq => '/komek/tez-tez-verilen-suallar',
      HelpPage.safety => '/komek/alici-tehlukesizliyi',
      HelpPage.postingRules => '/sehifeler/qaydalar',
      HelpPage.customsCalculator => '/sehifeler/gomruk-kalkulyatoru',
      HelpPage.dealersHelp => '/komek/avtosalonlar',
    };
    return sitePageUri(_siteUri, path, languageCode);
  }
}
