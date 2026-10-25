import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/features/help/domain/help_page.dart';
import 'package:avtoline_mobile/src/features/legal/presentation/legal_providers.dart';

final helpPageLinksProvider = Provider<HelpPageLinks>(
  (ref) => HelpPageLinks(ref.watch(appEnvironmentProvider).publicSiteUri),
);

/// Help and company pages — the web footer's groups, each row opening the
/// site's page in the browser, like the legal documents do.
class HelpScreen extends ConsumerWidget {
  const HelpScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = context.l10n;
    return Scaffold(
      appBar: AppBar(title: Text(l10n.helpTitle)),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.symmetric(vertical: AppSpacing.sm),
          children: [
            for (final entry in helpGroups.entries) ...[
              Padding(
                padding: const EdgeInsets.fromLTRB(
                  AppSpacing.lg,
                  AppSpacing.md,
                  AppSpacing.lg,
                  AppSpacing.xs,
                ),
                child: Text(
                  _groupLabel(context, entry.key),
                  style: Theme.of(context).textTheme.labelLarge?.copyWith(
                    color: Theme.of(context).colorScheme.onSurfaceVariant,
                  ),
                ),
              ),
              for (final page in entry.value)
                ListTile(
                  key: Key('help-${page.name}'),
                  leading: Icon(_icon(page)),
                  title: Text(_pageLabel(context, page)),
                  trailing: const Icon(Icons.open_in_new, size: 18),
                  onTap: () => _open(context, ref, page),
                ),
            ],
            Padding(
              padding: const EdgeInsets.all(AppSpacing.lg),
              child: Text(
                l10n.helpCanonicalNotice,
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _open(BuildContext context, WidgetRef ref, HelpPage page) async {
    final language = Localizations.localeOf(context).languageCode;
    final uri = ref.read(helpPageLinksProvider).uriFor(page, language);
    final opened = await ref.read(legalDocumentOpenerProvider).open(uri);
    if (!context.mounted || opened) return;
    ScaffoldMessenger.of(
      context,
    ).showSnackBar(SnackBar(content: Text(context.l10n.legalOpenError)));
  }
}

String _groupLabel(BuildContext context, HelpGroup group) => switch (group) {
  HelpGroup.help => context.l10n.helpGroupHelp,
  HelpGroup.company => context.l10n.helpGroupCompany,
  HelpGroup.showroom => context.l10n.helpGroupShowroom,
};

String _pageLabel(BuildContext context, HelpPage page) {
  final l10n = context.l10n;
  return switch (page) {
    HelpPage.about => l10n.helpAbout,
    HelpPage.contact => l10n.helpContact,
    HelpPage.blog => l10n.helpBlog,
    HelpPage.resources => l10n.helpResources,
    HelpPage.faq => l10n.helpFaq,
    HelpPage.safety => l10n.helpSafety,
    HelpPage.postingRules => l10n.helpPostingRules,
    HelpPage.customsCalculator => l10n.helpCustomsCalculator,
    HelpPage.dealersHelp => l10n.helpDealersHelp,
  };
}

IconData _icon(HelpPage page) => switch (page) {
  HelpPage.about => Icons.info_outline,
  HelpPage.contact => Icons.mail_outline,
  HelpPage.blog => Icons.article_outlined,
  HelpPage.resources => Icons.link,
  HelpPage.faq => Icons.help_outline,
  HelpPage.safety => Icons.shield_outlined,
  HelpPage.postingRules => Icons.rule,
  HelpPage.customsCalculator => Icons.calculate_outlined,
  HelpPage.dealersHelp => Icons.storefront_outlined,
};
