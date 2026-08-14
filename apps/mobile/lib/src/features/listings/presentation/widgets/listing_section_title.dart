import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';

/// A compact, muted, uppercase card-eyebrow label — "AVTOMOBIL", "BAN NÖVÜ
/// VƏ NƏSİL", "BAZAR"... — matching web's small card titles. Used at the
/// top of every card in the create-listing form instead of a full
/// page-sized headline, since the form has a dozen of these stacked in a
/// single scroll and each one claiming headline-sized type made the whole
/// page needlessly tall.
class ListingSectionTitle extends StatelessWidget {
  const ListingSectionTitle(this.text, {super.key});

  final String text;

  @override
  Widget build(BuildContext context) => Text(
    _uppercase(context, text),
    style: Theme.of(context).textTheme.labelLarge?.copyWith(
      color: AppColors.mutedInk,
      fontWeight: FontWeight.w700,
      letterSpacing: 0.6,
    ),
  );

  /// Dart's [String.toUpperCase] uses the plain Unicode mapping, where
  /// lowercase 'i' becomes dotless 'I' — correct for English, wrong for
  /// Azerbaijani (and Turkish), where 'i' has its own dotted capital
  /// 'İ'. Only rewritten for the 'az' locale so English/Russian text
  /// isn't affected.
  static String _uppercase(BuildContext context, String value) {
    final languageCode = Localizations.maybeLocaleOf(context)?.languageCode;
    final normalized = languageCode == 'az'
        ? value.replaceAll('i', 'İ')
        : value;
    return normalized.toUpperCase();
  }
}
