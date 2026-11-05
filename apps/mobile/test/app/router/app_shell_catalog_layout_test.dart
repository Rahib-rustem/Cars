import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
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
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_listing.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/listing_report_reason.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_providers.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_screen.dart';
import 'package:avtoline_mobile/src/features/favorites/domain/favorites_repository.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_controller.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

/// Reproduces the user's exact request against the *real* CatalogScreen
/// (real listing cards, real device size), wrapped exactly the way AppShell
/// wraps it — Scaffold(extendBody: true) with no outer bottom padding, so
/// the catalog always gets the *full* screen height and the bottom bar
/// simply overlays whatever's there (AppShell's own AnimatedSlide/overlay
/// behavior is covered separately in app_shell_test.dart). Confirms the
/// real card grid renders at full height without overflow — the vertical
/// cutoff is the physical screen edge, never an artificial boundary above
/// where the bar sits (istifadəçi: "vertical overflow screenin sonunda
/// olmalıdır").
void main() {
  const deviceSize = Size(390, 844); // iPhone 14 logical size

  testWidgets(
    'no overflow, real cards, full screen height (bar overlays, does not reserve space)',
    (tester) async {
      tester.view.physicalSize = deviceSize;
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);

      final repository = _FakeCatalogRepository(
        List.generate(
          12,
          (i) => CatalogListing(
            id: i,
            make: 'Mercedes-Benz',
            model: 'GLE $i',
            year: 2024,
            price: 90000,
          ),
        ),
      );

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            catalogRepositoryProvider.overrideWithValue(repository),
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
          child: MaterialApp(
            theme: AppTheme.light(),
            locale: const Locale('az'),
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
            home: const Scaffold(extendBody: true, body: CatalogScreen()),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(tester.takeException(), isNull);
      expect(
        tester.getSize(find.byType(CatalogScreen)).height,
        closeTo(deviceSize.height, 1),
      );
    },
  );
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

final class _FakeCatalogRepository implements CatalogRepository {
  _FakeCatalogRepository(this._items);
  final List<CatalogListing> _items;

  @override
  Future<Result<CatalogPage>> getListings({
    CatalogFilter filter = const CatalogFilter(),
    int page = 0,
    int size = 12,
  }) async => Success(
    CatalogPage(
      items: _items,
      page: 0,
      totalPages: 1,
      totalItems: _items.length,
      hasNextPage: false,
    ),
  );

  @override
  Future<Result<CatalogDetail>> getListing(int id) =>
      throw UnimplementedError();
  @override
  Future<Result<String>> revealContactPhone(int id) =>
      throw UnimplementedError();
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
  Future<Result<CatalogMeta>> getMeta() async => const Success(CatalogMeta());
  @override
  Future<Result<List<VehicleOption>>> searchCities(String query) async =>
      const Success([]);
  @override
  Future<Result<CatalogConfig>> getConfig() async =>
      const Success(CatalogConfig.fallback());

  @override
  Future<Result<void>> recordView(int id) async => const Success(null);
}
