import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/favorites/domain/favorites_repository.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_controller.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_providers.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/widgets/favorite_button.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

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

  testWidgets(
    'tapping while signed out, then completing login, actually saves the '
    'listing — the login prompt must not leave the original tap unfinished '
    '(same "resume the action after auth" pattern as InquiryStartButton)',
    (tester) async {
      final session = SessionController(_Auth())
        ..status = SessionStatus.anonymous;
      final repository = _RecordingFavoritesRepository();
      final router = GoRouter(
        initialLocation: '/',
        routes: [
          GoRoute(
            path: '/',
            builder: (_, _) =>
                const Scaffold(body: FavoriteButton(listingId: 7)),
          ),
          GoRoute(
            path: '/auth/otp',
            builder: (context, _) => Scaffold(
              body: TextButton(
                // Stands in for the real OTP screen's success path — what
                // matters here is only that the session becomes
                // authenticated and the route pops, same as after a real
                // OTP verification.
                onPressed: () {
                  session.authenticated(
                    const AuthUser(id: 1, phone: '+994501234567'),
                  );
                  Navigator.of(context).pop();
                },
                child: const Text('complete-login'),
              ),
            ),
          ),
        ],
      );

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            sessionControllerProvider.overrideWith((ref) => session),
            favoritesRepositoryProvider.overrideWithValue(repository),
            // favoritesControllerProvider is deliberately NOT overridden —
            // the real provider (favorites_providers.dart) watches
            // sessionControllerProvider and rebuilds a freshly-authenticated
            // FavoritesController once login completes, which is exactly
            // the mechanism the fix relies on.
          ],
          child: MaterialApp.router(
            routerConfig: router,
            locale: const Locale('az'),
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
          ),
        ),
      );
      await tester.pumpAndSettle();

      await tester.tap(find.byType(IconButton));
      await tester.pumpAndSettle();

      expect(find.text('complete-login'), findsOneWidget);
      expect(repository.savedListingId, isNull);

      await tester.tap(find.text('complete-login'));
      await tester.pumpAndSettle();

      expect(find.text('complete-login'), findsNothing);
      expect(repository.savedListingId, 7);
      expect(repository.savedFavorite, isTrue);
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

final class _RecordingFavoritesRepository implements FavoritesRepository {
  int? savedListingId;
  bool? savedFavorite;

  @override
  Future<Result<Set<int>>> getFavoriteIds() async => const Success({});

  @override
  Future<Result<void>> setFavorite(
    int listingId, {
    required bool favorite,
  }) async {
    savedListingId = listingId;
    savedFavorite = favorite;
    return const Success(null);
  }

  @override
  Future<Result<CatalogPage>> getFavorites({int page = 0, int size = 20}) =>
      throw UnimplementedError();
}
