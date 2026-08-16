import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/core/config/app_environment.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_meta.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_listing.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_providers.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_screen.dart';
import 'package:avtoline_mobile/src/features/favorites/domain/favorites_repository.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_controller.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

void main() {
  testWidgets(
    'create-listing FAB opens the form directly, even for an anonymous user',
    (tester) async {
      final repository = _FakeCatalogRepository([
        const Success(
          CatalogPage(
            items: [],
            page: 0,
            totalPages: 0,
            totalItems: 0,
            hasNextPage: false,
          ),
        ),
      ]);
      final router = GoRouter(
        initialLocation: '/',
        routes: [
          GoRoute(path: '/', builder: (_, _) => const CatalogScreen()),
          GoRoute(
            path: '/auth/otp',
            builder: (_, _) => const Scaffold(body: Text('otp-stub')),
          ),
          GoRoute(
            path: '/listings/create',
            builder: (_, _) => const Scaffold(body: Text('create-stub')),
          ),
        ],
      );

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            catalogRepositoryProvider.overrideWithValue(repository),
            favoritesControllerProvider.overrideWith(
              (ref) => FavoritesController(
                const _FakeFavoritesRepository(),
                authenticated: false,
              ),
            ),
            appEnvironmentProvider.overrideWithValue(
              AppEnvironment.development,
            ),
          ],
          child: MaterialApp.router(
            routerConfig: router,
            locale: const Locale('az'),
            theme: AppTheme.light(),
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
          ),
        ),
      );
      await tester.pumpAndSettle();

      await tester.tap(find.byType(FloatingActionButton));
      await tester.pumpAndSettle();

      expect(find.text('create-stub'), findsOneWidget);
      expect(find.text('otp-stub'), findsNothing);
    },
  );

  testWidgets('renders catalog cards without overflow at 320px', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(320, 700);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final repository = _FakeCatalogRepository([
      const Success(
        CatalogPage(
          items: [
            CatalogListing(
              id: 1,
              make: 'Mercedes-Benz',
              model: 'GLE 450 4MATIC',
              year: 2025,
              price: 125000,
              currency: 'AZN',
              mileage: 12000,
            ),
          ],
          page: 0,
          totalPages: 1,
          totalItems: 1,
          hasNextPage: false,
        ),
      ),
    ]);

    await _pumpCatalog(tester, repository);

    expect(find.text('Mercedes-Benz GLE 450 4MATIC'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('shows localized empty state and opens filters', (tester) async {
    final repository = _FakeCatalogRepository([
      const Success(
        CatalogPage(
          items: [],
          page: 0,
          totalPages: 0,
          totalItems: 0,
          hasNextPage: false,
        ),
      ),
    ]);

    await _pumpCatalog(tester, repository);
    expect(find.text('Uyğun elan tapılmadı'), findsOneWidget);

    await tester.tap(find.text('Filtr').last);
    await tester.pumpAndSettle();
    expect(find.text('Marka'), findsWidgets);
    expect(find.text('Axtar'), findsOneWidget);
  });

  testWidgets(
    'scrolling near the bottom loads the next page automatically — no '
    'load-more button exists to tap',
    (tester) async {
      tester.view.physicalSize = const Size(400, 800);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      CatalogListing item(int id) =>
          CatalogListing(id: id, make: 'BMW', model: '$id');
      final repository = _FakeCatalogRepository([
        Success(
          CatalogPage(
            items: List.generate(20, item),
            page: 0,
            totalPages: 2,
            totalItems: 21,
            hasNextPage: true,
          ),
        ),
        Success(
          CatalogPage(
            items: [item(20)],
            page: 1,
            totalPages: 2,
            totalItems: 21,
            hasNextPage: false,
          ),
        ),
      ]);

      await _pumpCatalog(tester, repository);
      expect(repository.callCount, 1);
      expect(find.byType(FilledButton), findsNothing);
      expect(find.text('Daha çox göstər'), findsNothing);

      final scrollable = tester.state<ScrollableState>(
        find.byType(Scrollable).first,
      );
      scrollable.position.jumpTo(scrollable.position.maxScrollExtent);
      await tester.pumpAndSettle();

      expect(repository.callCount, 2);
      // The new page grew the scrollable content — jump again to bring the
      // newly-appended last item into the built/visible range.
      scrollable.position.jumpTo(scrollable.position.maxScrollExtent);
      await tester.pumpAndSettle();

      expect(find.text('BMW 20'), findsOneWidget);
      expect(find.byType(FilledButton), findsNothing);
    },
  );

  testWidgets('offline state retries successfully', (tester) async {
    final repository = _FakeCatalogRepository([
      const Failure(NetworkFailure()),
      const Success(
        CatalogPage(
          items: [],
          page: 0,
          totalPages: 0,
          totalItems: 0,
          hasNextPage: false,
        ),
      ),
    ]);

    await _pumpCatalog(tester, repository);
    expect(find.text('İnternet bağlantısı yoxdur'), findsOneWidget);

    await tester.tap(find.text('Yenidən yoxla'));
    await tester.pumpAndSettle();
    expect(find.text('Uyğun elan tapılmadı'), findsOneWidget);
    expect(repository.callCount, 2);
  });
}

Future<void> _pumpCatalog(
  WidgetTester tester,
  CatalogRepository repository,
) async {
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        catalogRepositoryProvider.overrideWithValue(repository),
        favoritesControllerProvider.overrideWith(
          (ref) => FavoritesController(
            const _FakeFavoritesRepository(),
            authenticated: false,
          ),
        ),
      ],
      child: MaterialApp(
        locale: const Locale('az'),
        theme: AppTheme.light(),
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        home: const CatalogScreen(),
      ),
    ),
  );
  await tester.pumpAndSettle();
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
}

final class _FakeCatalogRepository implements CatalogRepository {
  _FakeCatalogRepository(this._results);

  final List<Result<CatalogPage>> _results;
  int callCount = 0;

  @override
  Future<Result<List<VehicleOption>>> getMakes() async => const Success([]);

  @override
  Future<Result<List<VehicleOption>>> getModels(String makeId) async =>
      const Success([]);

  @override
  Future<Result<CatalogMeta>> getMeta() async => const Success(CatalogMeta());

  @override
  Future<Result<CatalogDetail>> getListing(int id) {
    throw UnimplementedError();
  }

  @override
  Future<Result<String>> revealContactPhone(int id) {
    throw UnimplementedError();
  }

  @override
  Future<Result<CatalogPage>> getListings({
    CatalogFilter filter = const CatalogFilter(),
    int page = 0,
    int size = 20,
  }) async {
    final index = callCount.clamp(0, _results.length - 1);
    callCount += 1;
    return _results[index];
  }
}
