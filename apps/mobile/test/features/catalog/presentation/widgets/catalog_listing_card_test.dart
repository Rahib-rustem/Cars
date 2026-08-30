import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_listing.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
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
          home: Scaffold(body: CatalogListingCard(listing: listing)),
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

    // Badge on the photo + location line (web CarCard also replaces city with Sifarişlə).
    expect(find.text('Sifarişlə'), findsNWidgets(2));
    expect(find.text('Qəzalı'), findsNothing);
  });

  testWidgets('both flags show both badges together', (tester) async {
    await pumpCard(
      tester,
      baseListing.copyWithBadges(forParts: true, availableByOrder: true),
    );

    expect(find.text('Qəzalı'), findsOneWidget);
    expect(find.text('Sifarişlə'), findsNWidgets(2));
  });

  testWidgets(
    'a live salon listing shows the Salon badge',
    (tester) async {
      await pumpCard(tester, baseListing.copyWithBadges(hasShowroom: true));

      expect(find.text('Salon'), findsOneWidget);
    },
  );

  testWidgets(
    'Salon is suppressed on an order (Sifarişlə) listing — the two labels '
    'never show together, mirroring web',
    (tester) async {
      await pumpCard(
        tester,
        baseListing.copyWithBadges(
          hasShowroom: true,
          availableByOrder: true,
        ),
      );

      expect(find.text('Salon'), findsNothing);
      expect(find.text('Sifarişlə'), findsNWidgets(2));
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

      expect(find.text('Sifarişlə'), findsNWidgets(2));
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

  testWidgets(
    'at most 2 badges show at once, matching web\'s cap',
    (tester) async {
      await pumpCard(
        tester,
        baseListing.copyWithBadges(forParts: true, hasShowroom: true),
      );

      expect(find.text('Qəzalı'), findsOneWidget);
      expect(find.text('Salon'), findsOneWidget);
    },
  );

  testWidgets(
    'a USD listing shows the converted manat line above the posted dollars',
    (tester) async {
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

      expect(find.text('≈ 72.590 ₼'), findsOneWidget);
      expect(find.text('42.700 USD'), findsOneWidget);
    },
  );

  testWidgets(
    'an AZN by-order listing does not use ≈ — that mark is USD conversion',
    (tester) async {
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

      expect(find.text('80.800 AZN'), findsOneWidget);
      expect(find.textContaining('≈'), findsNothing);
    },
  );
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
