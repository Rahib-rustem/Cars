import 'package:intl/intl.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';

/// Gallery/detail posted-time — "Bu gün, 14:32" / "Dünən, 09:15" / "30.08.2026 12:50".
/// Matches web detail `formatDateTime` for older listings and mobile gallery overlay
/// for today/yesterday (comma before time).
String formatListingPostedTime(AppLocalizations l10n, DateTime date) {
  final local = date.toLocal();
  final locale = l10n.localeName;
  final time = DateFormat.Hm(locale).format(local);
  final now = DateTime.now();
  final daysAgo = DateTime(
    now.year,
    now.month,
    now.day,
  ).difference(DateTime(local.year, local.month, local.day)).inDays;

  if (daysAgo == 0) return '${l10n.dateToday}, $time';
  if (daysAgo == 1) return '${l10n.dateYesterday}, $time';
  final day = DateFormat('dd.MM.yyyy', locale).format(local);
  return '$day $time';
}
