import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_config.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_grouped_makes.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_meta.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/listing_report_reason.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_providers.dart';
import 'package:avtoline_mobile/src/features/favorites/domain/favorites_repository.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_controller.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_providers.dart';
import 'package:avtoline_mobile/src/features/search/domain/search_match.dart';
import 'package:avtoline_mobile/src/features/search/domain/search_repository.dart';
import 'package:avtoline_mobile/src/features/search/presentation/search_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

void main() {
  testWidgets(
    'typing a query under 2 characters shows no results and no empty state',
    (tester) async {
      final search = _FakeSearchRepository(const Success([]));
      await _pumpSearch(tester, search: search);

      await tester.enterText(find.byType(TextField), 'b');
      await tester.pump(const Duration(milliseconds: 350));

      expect(find.text('Nəticə tapılmadı'), findsNothing);
      expect(search.calls, isEmpty);
    },
  );

  testWidgets('a real query shows results with their live listing counts', (
    tester,
  ) async {
    final search = _FakeSearchRepository(
      const Success([
        SearchMatch(make: 'Buick', label: 'Buick', count: 2),
        SearchMatch(make: 'Buick', model: 'Encore', label: 'Buick Encore', count: 1),
      ]),
    );
    await _pumpSearch(tester, search: search);

    await tester.enterText(find.byType(TextField), 'buick');
    await tester.pump(const Duration(milliseconds: 350));
    await tester.pump();

    expect(find.text('Buick'), findsOneWidget);
    expect(find.text('Buick Encore'), findsOneWidget);
    expect(find.text('2 elan'), findsOneWidget);
    expect(search.calls, ['buick']);
  });

  testWidgets('no results for a real query shows the empty state', (
    tester,
  ) async {
    final search = _FakeSearchRepository(const Success([]));
    await _pumpSearch(tester, search: search);

    await tester.enterText(find.byType(TextField), 'zzzzz');
    await tester.pump(const Duration(milliseconds: 350));
    await tester.pump();

    expect(find.text('Nəticə tapılmadı'), findsOneWidget);
  });

  testWidgets('the clear button resets the field and hides results', (
    tester,
  ) async {
    final search = _FakeSearchRepository(
      const Success([SearchMatch(make: 'Kia', label: 'Kia', count: 4)]),
    );
    await _pumpSearch(tester, search: search);

    await tester.enterText(find.byType(TextField), 'kia');
    await tester.pump(const Duration(milliseconds: 350));
    await tester.pump();
    expect(find.text('Kia'), findsOneWidget);

    await tester.tap(find.byIcon(Icons.close));
    await tester.pump();

    expect(find.text('Kia'), findsNothing);
    expect(tester.widget<TextField>(find.byType(TextField)).controller?.text, isEmpty);
  });

  testWidgets(
    'tapping a make+model result opens the catalog pre-filtered to it',
    (tester) async {
      final search = _FakeSearchRepository(
        const Success([
          SearchMatch(make: 'Buick', model: 'Encore', label: 'Buick Encore', count: 1),
        ]),
      );
      final catalog = _RecordingCatalogRepository();
      await _pumpSearch(tester, search: search, catalog: catalog);

      await tester.enterText(find.byType(TextField), 'encore');
      await tester.pump(const Duration(milliseconds: 350));
      await tester.pump();

      await tester.tap(find.text('Buick Encore'));
      await tester.pumpAndSettle();

      expect(catalog.lastFilter?.make, 'Buick');
      expect(catalog.lastFilter?.model, 'Encore');
    },
  );
}

Future<void> _pumpSearch(
  WidgetTester tester, {
  required SearchRepository search,
  CatalogRepository? catalog,
}) async {
  final router = GoRouter(
    initialLocation: '/search',
    routes: [
      GoRoute(
        path: '/search',
        builder: (context, state) => const SearchRoute().build(context, state),
      ),
      // CatalogRoute is nested under HomeRoute in the real app_router.dart
      // (so it stays inside AppShell's Navigator, keeping the bottom bar
      // visible) — its generated $catalogRoute getter isn't a standalone
      // top-level RouteBase for that reason. This plain GoRoute decodes the
      // same make/model query params $CatalogRoute._fromState does.
      GoRoute(
        path: '/catalog',
        builder: (context, state) => CatalogRoute(
          make: state.uri.queryParameters['make'],
          model: state.uri.queryParameters['model'],
        ).build(context, state),
      ),
    ],
  );
  addTearDown(router.dispose);

  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        searchRepositoryProvider.overrideWithValue(search),
        catalogRepositoryProvider.overrideWithValue(
          catalog ?? _RecordingCatalogRepository(),
        ),
        catalogConfigProvider.overrideWith(
          (ref) async => const CatalogConfig.fallback(),
        ),
        favoritesControllerProvider.overrideWith(
          (ref) => FavoritesController(
            const _FakeFavoritesRepository(),
            authenticated: false,
          ),
        ),
        sessionControllerProvider.overrideWith(
          (ref) => SessionController(_Auth()),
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

final class _FakeSearchRepository implements SearchRepository {
  _FakeSearchRepository(this._result);

  final Result<List<SearchMatch>> _result;
  final List<String> calls = [];

  @override
  Future<Result<List<SearchMatch>>> suggest(String query) async {
    calls.add(query);
    return _result;
  }
}

/// Records the last filter the (real) CatalogScreen asked for — enough to
/// prove a tapped search result carries make/model through, without needing
/// a full fake catalog page response.
final class _RecordingCatalogRepository implements CatalogRepository {
  CatalogFilter? lastFilter;

  @override
  Future<Result<CatalogPage>> getListings({
    CatalogFilter filter = const CatalogFilter(),
    int page = 0,
    int size = 12,
  }) async {
    lastFilter = filter;
    return const Success(
      CatalogPage(items: [], page: 0, totalPages: 0, totalItems: 0, hasNextPage: false),
    );
  }

  @override
  Future<Result<CatalogDetail>> getListing(int id) => throw UnimplementedError();

  @override
  Future<Result<String>> revealContactPhone(int id) => throw UnimplementedError();

  @override
  Future<Result<void>> reportListing(
    int id,
    ListingReportReason reason,
    String? message,
  ) => throw UnimplementedError();

  @override
  Future<Result<bool>> hasReportedListing(int id) => throw UnimplementedError();

  @override
  Future<Result<List<VehicleOption>>> getMakes() async => const Success([]);

  @override
  Future<Result<List<VehicleOption>>> searchMakes(String query) async =>
      const Success([]);

  @override
  Future<Result<CatalogGroupedMakes>> getGroupedMakes() =>
      throw UnimplementedError();

  @override
  Future<Result<List<VehicleOption>>> getModels(String makeId) async =>
      const Success([]);

  @override
  Future<Result<List<VehicleOption>>> searchModels(
    String makeId, {
    String query = '',
  }) async => const Success([]);

  @override
  Future<Result<CatalogMeta>> getMeta() => throw UnimplementedError();

  @override
  Future<Result<List<VehicleOption>>> searchCities(String query) async =>
      const Success([]);

  @override
  Future<Result<CatalogConfig>> getConfig() async =>
      const Success(CatalogConfig.fallback());

  @override
  Future<Result<void>> recordView(int id) async => const Success(null);
}

final class _FakeFavoritesRepository implements FavoritesRepository {
  const _FakeFavoritesRepository();

  @override
  Future<Result<Set<int>>> getFavoriteIds() async => const Success({});

  @override
  Future<Result<void>> setFavorite(int listingId, {required bool favorite}) =>
      throw UnimplementedError();

  @override
  Future<Result<CatalogPage>> getFavorites({int page = 0, int size = 20}) =>
      throw UnimplementedError();
}

final class _Auth implements AuthRepository {
  @override
  Future<Result<AuthUser?>> restoreSession() async => const Success(null);
  @override
  Future<void> clearLocalSession() async {}
  @override
  Future<Result<void>> logout() async => const Success(null);
  @override
  Future<Result<void>> logoutAll() async => const Success(null);
  @override
  Future<Result<String?>> sendOtp(String phone) async => const Success(null);
  @override
  Future<Result<AuthUser>> validateSession() async =>
      const Success(AuthUser(id: 1, phone: '+994501234567'));
  @override
  Future<Result<AuthUser>> verifyOtp({
    required String phone,
    required String code,
  }) async => const Success(AuthUser(id: 1, phone: '+994501234567'));
}
