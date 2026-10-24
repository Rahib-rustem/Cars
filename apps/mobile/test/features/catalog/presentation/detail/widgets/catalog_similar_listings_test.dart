import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_listing.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_meta.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/catalog_similar_listings.dart';
import 'package:avtoline_mobile/src/features/favorites/domain/favorites_repository.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_controller.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../../test_support/catalog_repository_vehicle_search_stubs.dart';
import 'package:go_router/go_router.dart';

void main() {
  const detail = CatalogDetail(
    id: 1,
    make: 'Toyota',
    model: 'Camry',
    media: [],
  );

  Future<void> pumpWidget(
    WidgetTester tester,
    CatalogRepository repository,
  ) async {
    final router = GoRouter(
      initialLocation: '/',
      routes: [
        GoRoute(
          path: '/',
          builder: (_, _) => Scaffold(
            body: SingleChildScrollView(
              child: CatalogSimilarListings(
                detail: detail,
                repository: repository,
              ),
            ),
          ),
        ),
        GoRoute(
          path: '/catalog/:listingId',
          builder: (_, _) => const Scaffold(body: Text('detail-stub')),
        ),
      ],
    );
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
        child: MaterialApp.router(
          routerConfig: router,
          theme: AppTheme.light(),
          locale: const Locale('az'),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
        ),
      ),
    );
    await tester.pumpAndSettle();
  }

  testWidgets('renders nothing at all when there are no similar listings', (
    tester,
  ) async {
    await pumpWidget(tester, _FakeCatalogRepository(byModel: [], byMake: []));

    expect(find.text('Oxşar elanlar'), findsNothing);
    expect(find.byType(CatalogSimilarListings), findsOneWidget);
  });

  testWidgets(
    'shows same make+model listings first, excluding the viewed listing',
    (tester) async {
      await pumpWidget(
        tester,
        _FakeCatalogRepository(
          byModel: [
            const CatalogListing(id: 1, make: 'Toyota', model: 'Camry'),
            const CatalogListing(id: 2, make: 'Toyota', model: 'Camry'),
          ],
          byMake: [],
        ),
      );

      expect(find.text('Oxşar elanlar'), findsOneWidget);
      expect(find.text('Toyota Camry'), findsOneWidget);
    },
  );

  testWidgets(
    'tops up with same-make listings when fewer than 4 model matches, '
    'de-duplicating by id and capping at 4',
    (tester) async {
      await pumpWidget(
        tester,
        _FakeCatalogRepository(
          byModel: [
            const CatalogListing(id: 2, make: 'Toyota', model: 'Camry'),
          ],
          byMake: [
            const CatalogListing(id: 2, make: 'Toyota', model: 'Camry'),
            const CatalogListing(id: 3, make: 'Toyota', model: 'Corolla'),
            const CatalogListing(id: 4, make: 'Toyota', model: 'Corolla'),
            const CatalogListing(id: 5, make: 'Toyota', model: 'Corolla'),
            const CatalogListing(id: 6, make: 'Toyota', model: 'Corolla'),
          ],
        ),
      );

      expect(find.text('Oxşar elanlar'), findsOneWidget);
      expect(find.text('Toyota Camry'), findsOneWidget);
      expect(find.text('Toyota Corolla'), findsNWidgets(3));
    },
  );

  testWidgets('tapping a card navigates to its detail page', (tester) async {
    await pumpWidget(
      tester,
      _FakeCatalogRepository(
        byModel: [const CatalogListing(id: 2, make: 'Toyota', model: 'Camry')],
        byMake: [],
      ),
    );

    await tester.tap(find.text('Toyota Camry'));
    await tester.pumpAndSettle();

    expect(find.text('detail-stub'), findsOneWidget);
  });
}

final class _FakeCatalogRepository
    with CatalogRepositoryVehicleSearchStubs
    implements CatalogRepository {
  const _FakeCatalogRepository({required this.byModel, required this.byMake});

  final List<CatalogListing> byModel;
  final List<CatalogListing> byMake;

  @override
  Future<Result<List<VehicleOption>>> getMakes() async => const Success([]);

  @override
  Future<Result<List<VehicleOption>>> getModels(String makeId) async =>
      const Success([]);

  @override
  Future<Result<CatalogMeta>> getMeta() async => const Success(CatalogMeta());

  @override
  Future<Result<List<VehicleOption>>> searchCities(String query) async =>
      const Success([]);

  @override
  Future<Result<CatalogDetail>> getListing(int id) async =>
      throw UnimplementedError();

  @override
  Future<Result<String>> revealContactPhone(int id) async =>
      const Success('+994501234567');

  @override
  Future<Result<CatalogPage>> getListings({
    CatalogFilter filter = const CatalogFilter(),
    int page = 0,
    int size = 20,
  }) async {
    final items = filter.model != null ? byModel : byMake;
    return Success(
      CatalogPage(
        items: items,
        page: 0,
        totalPages: 1,
        totalItems: items.length,
        hasNextPage: false,
      ),
    );
  }

  @override
  Future<Result<void>> recordView(int id) async => const Success(null);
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
