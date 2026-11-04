import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_config.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_listing.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_providers.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_listing_card.dart';
import 'package:avtoline_mobile/src/features/favorites/domain/favorites_repository.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_controller.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  const baseListing = CatalogListing(id: 1, make: 'Toyota', model: 'Camry');

  Future<void> pumpCard(WidgetTester tester, CatalogListing listing) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          catalogConfigProvider.overrideWith(
            (ref) async => const CatalogConfig.fallback(),
          ),
          favoritesControllerProvider.overrideWith(
            (ref) => FavoritesController(
              const _FakeFavoritesRepository(),
              authenticated: false,
            ),
          ),
        ],
        child: MaterialApp(
          theme: AppTheme.light(),
          locale: const Locale('az'),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: Scaffold(
            body: SizedBox(
              width: 171,
              height: 248,
              child: CatalogListingCard(listing: listing),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
  }

  testWidgets('a plain listing shows no badges', (tester) async {
    await pumpCard(tester, baseListing);

    expect(find.text('Qəzalı'), findsNothing);
    expect(find.text('Sifarişlə'), findsNothing);
    expect(find.text('Salon'), findsNothing);
  });

  testWidgets('forParts shows the accident-damaged badge', (tester) async {
    await pumpCard(tester, baseListing.copyWithBadges(forParts: true));

    expect(find.text('Qəzalı'), findsOneWidget);
    expect(find.text('Sifarişlə'), findsNothing);
  });

  testWidgets('availableByOrder shows the by-order badge', (tester) async {
    await pumpCard(tester, baseListing.copyWithBadges(availableByOrder: true));

    // “Sifarişlə” appears only once on the photo; the footer is reserved
    // for the full publication date.
    expect(find.text('Sifarişlə'), findsNWidgets(2)); // photo badge + the place line (no date here)
    expect(find.text('Qəzalı'), findsNothing);
  });

  testWidgets('both flags show both badges together', (tester) async {
    await pumpCard(
      tester,
      baseListing.copyWithBadges(forParts: true, availableByOrder: true),
    );

    expect(find.text('Qəzalı'), findsOneWidget);
    expect(find.text('Sifarişlə'), findsNWidgets(2)); // photo badge + the place line (no date here)
  });

  testWidgets('a live salon listing shows the Salon badge', (tester) async {
    await pumpCard(tester, baseListing.copyWithBadges(hasShowroom: true));

    expect(find.text('Salon'), findsOneWidget);
  });

  testWidgets(
    'Salon is suppressed on an order (Sifarişlə) listing — the two labels '
    'never show together, mirroring web',
    (tester) async {
      await pumpCard(
        tester,
        baseListing.copyWithBadges(hasShowroom: true, availableByOrder: true),
      );

      expect(find.text('Salon'), findsNothing);
      expect(find.text('Sifarişlə'), findsNWidgets(2)); // photo badge + the place line (no date here)
    },
  );

  testWidgets(
    'an official in-stock listing shows Rəsmi and hides Salon and Sifarişlə',
    (tester) async {
      await pumpCard(
        tester,
        baseListing.copyWithBadges(isOfficial: true, dealerVerified: true),
      );

      expect(find.text('Rəsmi'), findsOneWidget);
      expect(find.text('Salon'), findsNothing);
      expect(find.text('Sifarişlə'), findsNothing);
    },
  );

  testWidgets(
    'an official by-order listing shows Sifarişlə, not Rəsmi or Salon',
    (tester) async {
      await pumpCard(
        tester,
        baseListing.copyWithBadges(
          isOfficial: true,
          dealerVerified: true,
          availableByOrder: true,
        ),
      );

      expect(find.text('Sifarişlə'), findsNWidgets(2)); // photo badge + the place line (no date here)
      expect(find.text('Rəsmi'), findsNothing);
      expect(find.text('Salon'), findsNothing);
    },
  );

  testWidgets(
    'a verified dealer without a showroom listing has no Salon chip',
    (tester) async {
      await pumpCard(
        tester,
        baseListing.copyWithBadges(dealerVerified: true, hasShowroom: false),
      );

      expect(find.text('Salon'), findsNothing);
    },
  );

  testWidgets('at most 2 badges show at once, matching web\'s cap', (
    tester,
  ) async {
    await pumpCard(
      tester,
      baseListing.copyWithBadges(forParts: true, hasShowroom: true),
    );

    expect(find.text('Qəzalı'), findsOneWidget);
    expect(find.text('Salon'), findsOneWidget);
  });

  testWidgets('a USD listing shows foreign and AZN grouped on one line', (
    tester,
  ) async {
    await pumpCard(
      tester,
      const CatalogListing(
        id: 2,
        make: 'Toyota',
        model: 'Camry',
        price: 42700,
        currency: 'USD',
      ),
    );

    expect(find.text('72.590 ₼'), findsOneWidget);
    expect(find.text('42.700'), findsOneWidget);
    expect(find.text(r'$'), findsOneWidget);

    final foreignBox = tester.getRect(find.text('42.700'));
    final aznBox = tester.getRect(find.text('72.590 ₼'));
    expect(aznBox.top, lessThan(foreignBox.top));
    expect(foreignBox.left, closeTo(aznBox.left, 4));
  });

  testWidgets('a USD listing fits a catalog grid cell without overflow', (
    tester,
  ) async {
    const cellWidth = 171.0;
    const cellHeight = 248.0;
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          catalogConfigProvider.overrideWith(
            (ref) async => const CatalogConfig.fallback(),
          ),
          favoritesControllerProvider.overrideWith(
            (ref) => FavoritesController(
              const _FakeFavoritesRepository(),
              authenticated: false,
            ),
          ),
        ],
        child: MaterialApp(
          theme: AppTheme.light(),
          locale: const Locale('az'),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: Scaffold(
            body: SizedBox(
              width: cellWidth,
              height: cellHeight,
              child: const CatalogListingCard(
                listing: CatalogListing(
                  id: 2,
                  make: 'Changan',
                  model: 'CS 55 Plus',
                  year: 2026,
                  mileage: 0,
                  price: 19800,
                  currency: 'USD',
                  location: 'Bakı',
                ),
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'a by-order listing: "Sifarişlə, <full date>" instead of the city',
    (tester) async {
      await pumpCard(
        tester,
        CatalogListing(
          id: 5,
          make: 'Toyota',
          model: 'Camry',
          location: 'Bakı',
          availableByOrder: true,
          createdAt: DateTime(2026, 3, 15, 11, 30),
        ),
      );

      expect(find.text('Sifarişlə'), findsOneWidget); // photo badge
      expect(find.textContaining('Bakı'), findsNothing);
      // The place reads "Sifarişlə" (no city yet), as on the source and web.
      expect(find.text('Sifarişlə, 15.03.2026 11:30'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'a by-order foreign-price card fits "Sifarişlə, <full date>"',
    (tester) async {
      await pumpCard(
        tester,
        CatalogListing(
          id: 6,
          make: 'Changan',
          model: 'Qiyuan Q07',
          year: 2026,
          mileage: 0,
          price: 26500,
          currency: 'USD',
          availableByOrder: true,
          createdAt: DateTime(2026, 8, 30, 12, 50),
        ),
      );

      expect(find.text('Sifarişlə'), findsOneWidget); // photo badge
      expect(find.text('Sifarişlə, 30.08.2026 12:50'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'a by-order listing without customs shows the ≈ total (price + estimate) as its price',
    (tester) async {
      await pumpCard(
        tester,
        const CatalogListing(
          id: 7,
          make: 'Toyota',
          model: 'Prius',
          price: 12800,
          currency: 'USD',
          availableByOrder: true,
          customsIncluded: false,
          customsDutyEstimate: 7332,
        ),
      );

      expect(find.textContaining('29.092'), findsOneWidget);
      expect(find.textContaining('21.760'), findsNothing);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('a USD listing keeps AZN above the foreign price', (
    tester,
  ) async {
    await pumpCard(
      tester,
      const CatalogListing(
        id: 10,
        make: 'Toyota',
        model: 'Camry',
        price: 42700,
        currency: 'USD',
      ),
    );

    final foreignBox = tester.getRect(find.text('42.700'));
    final aznBox = tester.getRect(find.text('72.590 ₼'));
    expect(aznBox.top, lessThan(foreignBox.top));
    expect(foreignBox.left, closeTo(aznBox.left, 4));
  });

  testWidgets('300.000 EUR listing fits a catalog grid cell without overflow', (
    tester,
  ) async {
    await pumpCard(
      tester,
      const CatalogListing(
        id: 11,
        make: 'Mercedes-Benz',
        model: 'S-Class',
        price: 300000,
        currency: 'EUR',
      ),
    );

    expect(tester.takeException(), isNull);
    expect(find.text('555.000 ₼'), findsOneWidget);
    expect(find.text('300.000'), findsOneWidget);
    expect(find.text('€'), findsOneWidget);
  });

  testWidgets(
    'a large USD listing scales down the price row instead of ellipsis',
    (tester) async {
      const cellWidth = 171.0;
      const cellHeight = 248.0;
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            catalogConfigProvider.overrideWith(
              (ref) async => const CatalogConfig.fallback(),
            ),
            favoritesControllerProvider.overrideWith(
              (ref) => FavoritesController(
                const _FakeFavoritesRepository(),
                authenticated: false,
              ),
            ),
          ],
          child: MaterialApp(
            theme: AppTheme.light(),
            locale: const Locale('az'),
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
            home: Scaffold(
              body: SizedBox(
                width: cellWidth,
                height: cellHeight,
                child: const CatalogListingCard(
                  listing: CatalogListing(
                    id: 9,
                    make: 'Mercedes-Benz',
                    model: 'S-Class',
                    year: 2024,
                    mileage: 0,
                    price: 9999999,
                    currency: 'USD',
                    location: 'Bakı',
                  ),
                ),
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.textContaining('9.999.999'), findsOneWidget);
      expect(find.textContaining('16.999.998'), findsOneWidget);
      expect(find.text(r'$'), findsOneWidget);
      expect(tester.takeException(), isNull);
      expect(find.byType(FittedBox), findsOneWidget);
    },
  );

  testWidgets('shows city and publish date on the footer line', (tester) async {
    await pumpCard(
      tester,
      CatalogListing(
        id: 4,
        make: 'Toyota',
        model: 'Camry',
        location: 'Bakı',
        createdAt: DateTime(2026, 3, 15, 11, 30),
      ),
    );

    expect(find.text('Bakı, 15.03.2026 11:30'), findsOneWidget);
  });

  testWidgets('an AZN by-order listing uses ≈ for estimated price', (
    tester,
  ) async {
    await pumpCard(
      tester,
      const CatalogListing(
        id: 3,
        make: 'Toyota',
        model: 'Camry',
        price: 80800,
        currency: 'AZN',
        availableByOrder: true,
      ),
    );

    expect(find.text('≈ 80.800 ₼'), findsOneWidget);
  });

  // catalogListingCardHeight(cellWidth) is what every grid (catalog,
  // favorites, dealer detail, similar listings) must pass as its fixed
  // mainAxisExtent/height. A flat constant broke on wider cells: the photo
  // grows with cell width (AspectRatio 4/3) while the text below it does
  // not, so a bigger phone's wider 2-column cell had less room for the
  // same 2-line foreign-price + title + spec + footer than a narrow one
  // and overflowed at the bottom (istifadəçi: "elan kartlarında aşağı
  // hissədə... bottom overflowed by pixel errorudur", 2026-09-05, seen on
  // both the home catalog grid and a dealer's own listings grid).
  for (final cellWidth in [171.0, 200.0, 230.0, 260.0, 325.0]) {
    testWidgets('a USD listing fits a $cellWidth-wide grid cell using '
        'catalogListingCardHeight', (tester) async {
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            catalogConfigProvider.overrideWith(
              (ref) async => const CatalogConfig.fallback(),
            ),
            favoritesControllerProvider.overrideWith(
              (ref) => FavoritesController(
                const _FakeFavoritesRepository(),
                authenticated: false,
              ),
            ),
          ],
          child: MaterialApp(
            theme: AppTheme.light(),
            locale: const Locale('az'),
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
            home: Scaffold(
              body: SizedBox(
                width: cellWidth,
                height: catalogListingCardHeight(cellWidth),
                child: const CatalogListingCard(
                  listing: CatalogListing(
                    id: 20,
                    make: 'Changan',
                    model: 'CS 55 Plus',
                    year: 2026,
                    mileage: 0,
                    price: 19800,
                    currency: 'USD',
                    location: 'Bakı',
                    fuelType: 'petrol',
                    transmission: 'automatic',
                  ),
                ),
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(tester.takeException(), isNull);
    });
  }
}

extension on CatalogListing {
  CatalogListing copyWithBadges({
    bool forParts = false,
    bool availableByOrder = false,
    bool dealerVerified = false,
    bool hasShowroom = false,
    bool isOfficial = false,
  }) => CatalogListing(
    id: id,
    make: make,
    model: model,
    forParts: forParts,
    availableByOrder: availableByOrder,
    dealerVerified: dealerVerified,
    hasShowroom: hasShowroom,
    isOfficial: isOfficial,
  );
}

final class _FakeFavoritesRepository implements FavoritesRepository {
  const _FakeFavoritesRepository();

  @override
  Future<Result<Set<int>>> getFavoriteIds() async => const Success({});

  @override
  Future<Result<void>> setFavorite(
    int listingId, {
    required bool favorite,
  }) async => const Success(null);

  @override
  Future<Result<CatalogPage>> getFavorites({int page = 0, int size = 20}) =>
      throw UnimplementedError();
}
