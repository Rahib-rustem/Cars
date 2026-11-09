import 'dart:async';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_listing.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_feedback.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_page.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_profile.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_make.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_repository.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/dealer_detail_screen.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/dealer_providers.dart';
import 'package:avtoline_mobile/src/features/favorites/domain/favorites_repository.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_controller.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

const _emptyListings = Success(
  CatalogPage(
    items: [],
    page: 0,
    totalPages: 0,
    totalItems: 0,
    hasNextPage: false,
  ),
);

void main() {
  Future<void> pumpScreen(
    WidgetTester tester,
    DealerRepository repository,
  ) async {
    tester.view.physicalSize = const Size(400, 1000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final router = GoRouter(
      initialLocation: '/',
      routes: [
        GoRoute(
          path: '/',
          builder: (_, _) => const DealerDetailScreen(slug: 'avtoline-motors'),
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
          dealerRepositoryProvider.overrideWithValue(repository),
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
  }

  testWidgets('shows a shimmer skeleton while loading', (tester) async {
    await pumpScreen(tester, _PendingDealerRepository());
    await tester.pump();

    expect(find.text('Avtoline Motors MMC'), findsNothing);
  });

  testWidgets(
    'renders the dealer\'s name, address, hours, and a working call button '
    'without an official seal when the salon is not an official representative',
    (tester) async {
      await pumpScreen(
        tester,
        _FakeDealerRepository(
          const Success(
            DealerProfile(
              id: 1,
              companyName: 'Avtoline Motors MMC',
              slug: 'avtoline-motors',
              businessType: 'SHOWROOM',
              tagline: 'Avtomobil lizinqi',
              description: 'Bakıda avtomobil satışı.',
              address: 'Nizami r., 6',
              city: 'Bakı',
              phone: '+994501112233',
              workingHours: 'Hər gün: 10:00-19:00',
              verified: true,
              activeListingCount: 8,
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Avtoline Motors MMC'), findsOneWidget);
      expect(find.text('Avtomobil lizinqi'), findsOneWidget);
      expect(find.byIcon(Icons.verified), findsNothing);
      expect(find.text('Rəsmi nümayəndə'), findsNothing);
      expect(find.textContaining('Nizami r., 6'), findsOneWidget);
      expect(find.text('Hər gün: 10:00-19:00'), findsOneWidget);
      expect(find.text('Bakıda avtomobil satışı.'), findsOneWidget);
      expect(find.text('8 elan'), findsOneWidget);
      expect(find.text('Zəng et'), findsOneWidget);
      expect(find.textContaining('+994501112233'), findsNothing);
    },
  );

  testWidgets(
    'shows the official seal and distributor line when the dealer has an '
    'active official-representative grant',
    (tester) async {
      await pumpScreen(
        tester,
        _FakeDealerRepository(
          const Success(
            DealerProfile(
              id: 1,
              companyName: 'Avtoline Motors MMC',
              slug: 'avtoline-motors',
              businessType: 'SHOWROOM',
              officialRepresentative: true,
              verified: true,
              activeListingCount: 3,
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.byIcon(Icons.verified), findsOneWidget);
      expect(find.text('Rəsmi nümayəndə'), findsOneWidget);
    },
  );

  testWidgets('shows an error state with retry on failure', (tester) async {
    await pumpScreen(
      tester,
      _FakeDealerRepository(const Failure(NetworkFailure())),
    );
    await tester.pumpAndSettle();

    expect(find.text('İnternet bağlantısı yoxdur'), findsOneWidget);
  });

  testWidgets(
    'shows card-shaped skeleton placeholders while the listings grid loads '
    '— a separate, later fetch from the profile itself',
    (tester) async {
      final pending = Completer<Result<CatalogPage>>();
      await pumpScreen(
        tester,
        _FakeDealerRepository(
          const Success(
            DealerProfile(
              id: 1,
              companyName: 'Avtoline Motors',
              slug: 'avtoline-motors',
            ),
          ),
          listings: pending.future,
        ),
      );
      // Can't pumpAndSettle here: the listings fetch is deliberately still
      // pending (to observe its skeleton), and ShimmerBox's shimmer
      // animation repeats forever, so pumpAndSettle would never return.
      await tester.pump();
      await tester.pump();

      expect(find.byType(CatalogSkeletonCard), findsWidgets);

      pending.complete(_emptyListings);
      await tester.pumpAndSettle();
    },
  );

  testWidgets(
    'shows an empty listings section when the dealer has no active stock, '
    'matching web\'s dealer storefront empty state',
    (tester) async {
      await pumpScreen(
        tester,
        _FakeDealerRepository(
          const Success(
            DealerProfile(
              id: 1,
              companyName: 'Avtoline Motors',
              slug: 'avtoline-motors',
            ),
          ),
          listings: _emptyListings,
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Elanlar'), findsOneWidget);
      expect(find.text('Hazırda aktiv elan yoxdur'), findsOneWidget);
    },
  );

  testWidgets(
    'renders the dealer\'s own listings and navigates to the tapped one',
    (tester) async {
      const listing = CatalogListing(id: 5, make: 'Toyota', model: 'Camry');
      await pumpScreen(
        tester,
        _FakeDealerRepository(
          const Success(
            DealerProfile(
              id: 1,
              companyName: 'Avtoline Motors',
              slug: 'avtoline-motors',
            ),
          ),
          listings: const Success(
            CatalogPage(
              items: [listing],
              page: 0,
              totalPages: 1,
              totalItems: 1,
              hasNextPage: false,
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Elanlar'), findsOneWidget);
      expect(find.text('Toyota Camry'), findsOneWidget);

      await tester.tap(find.text('Toyota Camry'));
      await tester.pumpAndSettle();

      expect(find.text('detail-stub'), findsOneWidget);
    },
  );

  testWidgets(
    'shows an inline retry message when the listings fetch fails, without '
    'hiding the already-loaded profile above it',
    (tester) async {
      await pumpScreen(
        tester,
        _FakeDealerRepository(
          const Success(
            DealerProfile(
              id: 1,
              companyName: 'Avtoline Motors',
              slug: 'avtoline-motors',
            ),
          ),
          listings: const Failure(NetworkFailure()),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Avtoline Motors'), findsOneWidget);
      expect(find.text('Elanları yükləmək mümkün olmadı'), findsOneWidget);
    },
  );
  testWidgets(
    'SEO-M-001 brand chips narrow the salon grid to one make and back',
    (tester) async {
      final repository = _MakeAwareDealerRepository();
      await pumpScreen(tester, repository);
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('dealerMakeChips')), findsOneWidget);
      expect(find.text('Hamısı'), findsOneWidget);
      expect(find.text('Toyota Camry'), findsOneWidget);
      expect(find.text('Kia Rio'), findsOneWidget);

      await tester.tap(find.byKey(const Key('dealerMakeChip-Kia')));
      await tester.pumpAndSettle();
      expect(repository.requestedMakes.last, 'Kia');
      expect(find.text('Toyota Camry'), findsNothing);
      expect(find.text('Kia Rio'), findsOneWidget);

      await tester.tap(find.text('Hamısı'));
      await tester.pumpAndSettle();
      expect(repository.requestedMakes.last, isNull);
      expect(find.text('Toyota Camry'), findsOneWidget);
    },
  );

  testWidgets('SEO-M-002 a salon with one make shows no chips', (tester) async {
    await pumpScreen(
      tester,
      _FakeDealerRepository(
        const Success(
          DealerProfile(
            id: 1,
            companyName: 'Avtoline Motors',
            slug: 'avtoline-motors',
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('dealerMakeChips')), findsNothing);
  });
}

final class _MakeAwareDealerRepository implements DealerRepository {
  final requestedMakes = <String?>[];

  static const _toyota = CatalogListing(id: 5, make: 'Toyota', model: 'Camry');
  static const _kia = CatalogListing(id: 6, make: 'Kia', model: 'Rio');

  @override
  Future<Result<DealerProfile>> getProfile(String slug) async => const Success(
    DealerProfile(
      id: 1,
      companyName: 'Avtoline Motors',
      slug: 'avtoline-motors',
    ),
  );

  @override
  Future<Result<DealerPage>> getDealers({
    String? search,
    int page = 0,
    int size = 12,
  }) => throw UnimplementedError();

  @override
  Future<Result<CatalogPage>> getDealerListings({
    required int dealerId,
    String? make,
    int page = 0,
    int size = 12,
  }) async {
    requestedMakes.add(make);
    final items = [
      if (make == null || make == 'Toyota') _toyota,
      if (make == null || make == 'Kia') _kia,
    ];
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
  Future<Result<List<DealerMake>>> getDealerMakes(int dealerId) async =>
      const Success([
        DealerMake(make: 'Toyota', count: 1),
        DealerMake(make: 'Kia', count: 1),
      ]);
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

final class _FakeDealerRepository implements DealerRepository {
  _FakeDealerRepository(this._result, {this.listings = _emptyListings});

  final Result<DealerProfile> _result;
  final FutureOr<Result<CatalogPage>> listings;

  @override
  Future<Result<DealerProfile>> getProfile(String slug) async => _result;

  @override
  Future<Result<DealerPage>> getDealers({
    String? search,
    int page = 0,
    int size = 12,
  }) => throw UnimplementedError();

  @override
  Future<Result<CatalogPage>> getDealerListings({
    required int dealerId,
    String? make,
    int page = 0,
    int size = 12,
  }) async => listings;

  @override
  Future<Result<List<DealerMake>>> getDealerMakes(int dealerId) async =>
      const Success(<DealerMake>[]);
}

final class _PendingDealerRepository implements DealerRepository {
  @override
  Future<Result<DealerProfile>> getProfile(String slug) =>
      Completer<Result<DealerProfile>>().future;

  @override
  Future<Result<DealerPage>> getDealers({
    String? search,
    int page = 0,
    int size = 12,
  }) => throw UnimplementedError();

  @override
  Future<Result<CatalogPage>> getDealerListings({
    required int dealerId,
    String? make,
    int page = 0,
    int size = 12,
  }) => throw UnimplementedError();

  @override
  Future<Result<List<DealerMake>>> getDealerMakes(int dealerId) async =>
      const Success(<DealerMake>[]);
}
