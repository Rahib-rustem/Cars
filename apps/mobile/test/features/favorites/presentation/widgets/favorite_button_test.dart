import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/favorites/domain/favorites_repository.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_controller.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_providers.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/widgets/favorite_button.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets(
    'stays compact instead of the 48px Material default so it does not '
    'dominate a small listing card',
    (tester) async {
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
            locale: const Locale('az'),
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
            home: const Scaffold(body: FavoriteButton(listingId: 1)),
          ),
        ),
      );

      final button = tester.widget<IconButton>(find.byType(IconButton));
      expect(button.iconSize, lessThanOrEqualTo(16));
      expect(
        tester.getSize(find.byType(IconButton)).width,
        lessThanOrEqualTo(28),
      );
    },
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
