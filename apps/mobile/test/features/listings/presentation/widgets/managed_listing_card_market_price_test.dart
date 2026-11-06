import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_repository_impl.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/managed_listing_card.dart';

/// Web's `MarketPriceBadge` on the dealer's own listing card.
/// Case IDs: docs/flows/dealer-market-price/CASES.md (MP-M-*).
void main() {
  Future<void> pump(WidgetTester tester, ManagedListing listing) =>
      tester.pumpWidget(
        MaterialApp(
          locale: const Locale('az'),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: Scaffold(body: ManagedListingCard(listing: listing)),
        ),
      );

  for (final (position, label) in [
    (MarketPosition.below, 'Bazardan ucuz'),
    (MarketPosition.market, 'Bazar qiymətində'),
    (MarketPosition.above, 'Bazardan baha'),
  ]) {
    testWidgets('MP-M-001 $position: chip and the median written out', (
      tester,
    ) async {
      await pump(
        tester,
        ManagedListing(
          id: 7,
          make: 'Kia',
          model: 'Sportage',
          status: ManagedListingStatus.active,
          marketPrice: ListingMarketPrice(
            position: position,
            median: 31000,
            comparableCount: 34,
            currency: 'USD',
          ),
        ),
      );

      expect(
        find.byKey(const Key('managedListingMarketPrice')),
        findsOneWidget,
      );
      expect(find.text(label), findsOneWidget);
      expect(
        find.textContaining('Oxşar 34 elanın median qiyməti'),
        findsOneWidget,
      );
      expect(find.textContaining('USD'), findsWidgets);
    });
  }

  testWidgets('MP-M-002 no market price → no line', (tester) async {
    await pump(
      tester,
      const ManagedListing(
        id: 8,
        make: 'Kia',
        model: 'Rio',
        status: ManagedListingStatus.active,
      ),
    );
    expect(find.byKey(const Key('managedListingMarketPrice')), findsNothing);
  });

  group('MP-M-003 mapping from the API', () {
    test('available → domain value', () {
      final mapped = ListingRepositoryImpl.mapMarketPrice(
        MarketPrice(
          available: true,
          position: MarketPricePositionEnum.ABOVE,
          median: 30000,
          comparableCount: 7,
          currency: MarketPriceCurrencyEnum.USD,
        ),
      );
      expect(mapped?.position, MarketPosition.above);
      expect(mapped?.median, 30000);
      expect(mapped?.comparableCount, 7);
      expect(mapped?.currency, 'USD');
    });

    test('available=false or absent → nothing', () {
      expect(
        ListingRepositoryImpl.mapMarketPrice(MarketPrice(available: false)),
        isNull,
      );
      expect(ListingRepositoryImpl.mapMarketPrice(null), isNull);
    });
  });
}
