import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/core/datetime/listing_posted_time.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';

void main() {
  late AppLocalizations l10n;

  setUpAll(() async {
    await initializeDateFormatting('az');
  });

  setUp(() async {
    l10n = lookupAppLocalizations(const Locale('az'));
  });

  test('today includes comma before time', () {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day, 14, 32);
    expect(formatListingPostedTime(l10n, today), 'Bu gün, 14:32');
  });

  test('yesterday includes comma before time', () {
    final now = DateTime.now();
    final yesterday = DateTime(now.year, now.month, now.day - 1, 9, 15);
    expect(formatListingPostedTime(l10n, yesterday), 'Dünən, 09:15');
  });

  test('older dates use dd.MM.yyyy HH:mm', () {
    final date = DateTime(2026, 3, 15, 11, 30);
    expect(formatListingPostedTime(l10n, date), '15.03.2026 11:30');
  });
}
