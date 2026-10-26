import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/features/legal/domain/legal_document.dart';
import 'package:avtoline_mobile/src/features/legal/presentation/legal_providers.dart';

class LegalLinks extends ConsumerWidget {
  const LegalLinks({this.compact = false, super.key});

  final bool compact;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final buttons = [
      _LegalLink(document: LegalDocument.terms, label: context.l10n.legalTerms),
      _LegalLink(
        document: LegalDocument.privacy,
        label: context.l10n.legalPrivacy,
      ),
      if (!compact) ...[
        _LegalLink(
          document: LegalDocument.cookies,
          label: context.l10n.legalCookies,
        ),
        // the web footer's legal group carries it too
        _LegalLink(document: LegalDocument.law, label: context.l10n.legalLaw),
      ],
    ];
    return Wrap(
      alignment: compact ? WrapAlignment.center : WrapAlignment.start,
      spacing: 8,
      runSpacing: 4,
      children: buttons
          .map(
            (item) => TextButton(
              onPressed: () => _open(context, ref, item.document),
              child: Text(item.label),
            ),
          )
          .toList(),
    );
  }

  Future<void> _open(
    BuildContext context,
    WidgetRef ref,
    LegalDocument document,
  ) async {
    final language = Localizations.localeOf(context).languageCode;
    final uri = ref.read(legalDocumentLinksProvider).uriFor(document, language);
    final opened = await ref.read(legalDocumentOpenerProvider).open(uri);
    if (!context.mounted || opened) return;
    ScaffoldMessenger.of(
      context,
    ).showSnackBar(SnackBar(content: Text(context.l10n.legalOpenError)));
  }
}

final class _LegalLink {
  const _LegalLink({required this.document, required this.label});
  final LegalDocument document;
  final String label;
}
