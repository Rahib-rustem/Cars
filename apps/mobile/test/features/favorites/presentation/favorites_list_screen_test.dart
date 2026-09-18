import 'dart:async';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_listing.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_feedback.dart';
import 'package:avtoline_mobile/src/features/favorites/domain/favorites_repository.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_controller.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_list_screen.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

void main() {
  Future<void> pumpScreen(
    WidgetTester tester, {
    required FavoritesRepository repository,
    bool authenticated = true,
  }) async {
    tester.view.physicalSize = const Size(400, 800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final session = SessionController(_Auth());
    if (authenticated) {
      session.authenticated(const AuthUser(id: 1, phone: '+994501234567'));
    }
    final favoritesController = FavoritesController(
      repository,
      authenticated: authenticated,
    );
    final router = GoRouter(
      initialLocation: '/',
      routes: [
        GoRoute(path: '/', builder: (_, _) => const FavoritesListScreen()),
        GoRoute(
          path: '/auth/otp',
          builder: (_, _) => const Scaffold(body: Text('otp-stub')),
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
          sessionControllerProvider.overrideWith((ref) => session),
          favoritesRepositoryProvider.overrideWithValue(repository),
          favoritesControllerProvider.overrideWith(
            (ref) => favoritesController,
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

  testWidgets('an anonymous caller sees a sign-in prompt instead of the grid', (
    tester,
  ) async {
    await pumpScreen(
      tester,
      repository: _FakeFavoritesRepository(
        const Success(
          CatalogPage(
            items: [],
            page: 0,
            totalPages: 0,
            totalItems: 0,
            hasNextPage: false,
          ),
        ),
      ),
      authenticated: false,
    );
    await tester.pumpAndSettle();

    expect(find.text('Daxil ol'), findsOneWidget);
  });

  testWidgets('shows card-shaped skeleton placeholders while loading', (
    tester,
  ) async {
    final pending = Completer<Result<CatalogPage>>();
    await pumpScreen(tester, repository: _StallingFavoritesRepository(pending));
    await tester.pump();

    expect(find.byType(CatalogSkeletonCard), findsWidgets);
    expect(find.byType(CircularProgressIndicator), findsNothing);

    pending.complete(
      const Success(
        CatalogPage(
          items: [],
          page: 0,
          totalPages: 0,
          totalItems: 0,
          hasNextPage: false,
        ),
      ),
    );
    await tester.pumpAndSettle();
  });

  testWidgets('shows an empty state with a link to the catalog', (
    tester,
  ) async {
    await pumpScreen(
      tester,
      repository: _FakeFavoritesRepository(
        const Success(
          CatalogPage(
            items: [],
            page: 0,
            totalPages: 0,
            totalItems: 0,
            hasNextPage: false,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Saxlanılan elan yoxdur'), findsOneWidget);
  });

  testWidgets('shows an error state with retry on failure', (tester) async {
    await pumpScreen(
      tester,
      repository: _FakeFavoritesRepository(const Failure(NetworkFailure())),
    );
    await tester.pumpAndSettle();

    expect(find.text('İnternet bağlantısı yoxdur'), findsOneWidget);
  });

  testWidgets('renders favorited listings and navigates to the tapped one', (
    tester,
  ) async {
    const listing = CatalogListing(id: 5, make: 'Toyota', model: 'Camry');
    await pumpScreen(
      tester,
      repository: _FakeFavoritesRepository(
        const Success(
          CatalogPage(
            items: [listing],
            page: 0,
            totalPages: 1,
            totalItems: 1,
            hasNextPage: false,
          ),
        ),
        favoriteIds: {5},
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Toyota Camry'), findsOneWidget);

    await tester.tap(find.text('Toyota Camry'));
    await tester.pumpAndSettle();

    expect(find.text('detail-stub'), findsOneWidget);
  });

  testWidgets(
    'unfavoriting a card removes it from the list immediately — the list '
    'stays in sync with the same optimistic toggle the catalog grid uses',
    (tester) async {
      const listing = CatalogListing(id: 5, make: 'Toyota', model: 'Camry');
      await pumpScreen(
        tester,
        repository: _FakeFavoritesRepository(
          const Success(
            CatalogPage(
              items: [listing],
              page: 0,
              totalPages: 1,
              totalItems: 1,
              hasNextPage: false,
            ),
          ),
          favoriteIds: {5},
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Toyota Camry'), findsOneWidget);

      await tester.tap(find.byIcon(Icons.bookmark));
      await tester.pumpAndSettle();

      expect(find.text('Toyota Camry'), findsNothing);
      expect(find.text('Saxlanılan elan yoxdur'), findsOneWidget);
    },
  );

  testWidgets(
    'signing in from the sign-in gate loads the grid on its own — the user '
    'must not have to notice an error state and tap Retry themselves',
    (tester) async {
      tester.view.physicalSize = const Size(400, 800);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);

      const listing = CatalogListing(id: 5, make: 'Toyota', model: 'Camry');
      final repository = _FakeFavoritesRepository(
        const Success(
          CatalogPage(
            items: [listing],
            page: 0,
            totalPages: 1,
            totalItems: 1,
            hasNextPage: false,
          ),
        ),
        favoriteIds: {5},
      );
      final session = SessionController(_Auth());
      final router = GoRouter(
        initialLocation: '/',
        routes: [
          GoRoute(path: '/', builder: (_, _) => const FavoritesListScreen()),
          GoRoute(
            path: '/auth/otp',
            builder: (_, _) => const Scaffold(body: Text('otp-stub')),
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
            sessionControllerProvider.overrideWith((ref) => session),
            favoritesRepositoryProvider.overrideWithValue(repository),
            // favoritesControllerProvider deliberately NOT overridden — the
            // real provider (favorites_providers.dart) watches
            // sessionControllerProvider and only rebuilds/syncs the id-
            // membership set once authenticated, so this test exercises the
            // exact same wiring a real login goes through.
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

      // Confirms the fix, not just its absence: before it, initState
      // unconditionally called _controller.load() while still anonymous,
      // so by the time the sign-in gate below even renders, the controller
      // already held a stale 401 failure with nothing to ever retry it.
      expect(find.text('Daxil ol'), findsOneWidget);

      session.authenticated(const AuthUser(id: 1, phone: '+994501234567'));
      await tester.pumpAndSettle();

      expect(find.text('Daxil ol'), findsNothing);
      expect(find.text('Toyota Camry'), findsOneWidget);
    },
  );
}

final class _FakeFavoritesRepository implements FavoritesRepository {
  _FakeFavoritesRepository(this._result, {Set<int>? favoriteIds})
    : _favoriteIds = favoriteIds ?? const {};

  final Result<CatalogPage> _result;
  final Set<int> _favoriteIds;

  @override
  Future<Result<Set<int>>> getFavoriteIds() async => Success(_favoriteIds);

  @override
  Future<Result<void>> setFavorite(
    int listingId, {
    required bool favorite,
  }) async => const Success(null);

  @override
  Future<Result<CatalogPage>> getFavorites({
    int page = 0,
    int size = 20,
  }) async => _result;
}

final class _StallingFavoritesRepository implements FavoritesRepository {
  _StallingFavoritesRepository(this._pending);

  final Completer<Result<CatalogPage>> _pending;

  @override
  Future<Result<Set<int>>> getFavoriteIds() async => const Success({});

  @override
  Future<Result<void>> setFavorite(
    int listingId, {
    required bool favorite,
  }) async => const Success(null);

  @override
  Future<Result<CatalogPage>> getFavorites({int page = 0, int size = 20}) =>
      _pending.future;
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
