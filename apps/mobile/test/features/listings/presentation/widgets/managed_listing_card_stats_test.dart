import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/listing_stats.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/managed_listing_card.dart';

/// Web's `listing-stats30d` line on the dealer's own listing card.
void main() {
  Future<void> pump(WidgetTester tester, ManagedListing listing, {VoidCallback? onStats}) =>
      tester.pumpWidget(
        MaterialApp(
          locale: const Locale('az'),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: Scaffold(
            body: ManagedListingCard(listing: listing, onStats: onStats),
          ),
        ),
      );

  testWidgets('dealer listing: last-30-days figures and a way into statistics', (
    tester,
  ) async {
    var opened = false;
    await pump(
      tester,
      const ManagedListing(
        id: 7,
        make: 'Kia',
        model: 'Sportage',
        status: ManagedListingStatus.active,
        stats30d: ListingStatsTotals(
          views: 41,
          phoneReveals: 6,
          favorites: 2,
          inquiries: 3,
        ),
      ),
      onStats: () => opened = true,
    );

    expect(find.byKey(const Key('managedListingStats30d')), findsOneWidget);
    expect(find.text('41'), findsOneWidget);
    expect(find.text('6'), findsOneWidget);
    expect(find.text('3'), findsOneWidget);
    await tester.tap(find.text('Statistika'));
    expect(opened, isTrue);
  });

  testWidgets('a private seller listing (no stats) shows no line', (tester) async {
    await pump(
      tester,
      const ManagedListing(
        id: 8,
        make: 'Kia',
        model: 'Rio',
        status: ManagedListingStatus.active,
      ),
    );

    expect(find.byKey(const Key('managedListingStats30d')), findsNothing);
  });
}
