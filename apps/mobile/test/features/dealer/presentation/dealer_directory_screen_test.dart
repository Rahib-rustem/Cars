import 'dart:async';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/app/widgets/shimmer_box.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_page.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_profile.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_repository.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_summary.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/dealer_directory_screen.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/dealer_providers.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/widgets/dealer_grid_card.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

void main() {
  Future<void> pumpScreen(
    WidgetTester tester,
    DealerRepository repository,
  ) async {
    tester.view.physicalSize = const Size(400, 800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final router = GoRouter(
      initialLocation: '/',
      routes: [
        GoRoute(path: '/', builder: (_, _) => const DealerDirectoryScreen()),
        GoRoute(
          path: '/dealer/:slug',
          builder: (context, state) => Scaffold(
            body: Text('dealer-page-${state.pathParameters['slug']}'),
          ),
        ),
      ],
    );
    await tester.pumpWidget(
      ProviderScope(
        overrides: [dealerRepositoryProvider.overrideWithValue(repository)],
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

  testWidgets('shows grid-shaped skeleton placeholders while loading', (
    tester,
  ) async {
    final pending = Completer<Result<DealerPage>>();
    await pumpScreen(tester, _StallingDealerRepository(pending));
    await tester.pump();

    expect(find.byType(ShimmerBox), findsWidgets);
    expect(find.byType(GridView), findsOneWidget);
    expect(find.byType(CircularProgressIndicator), findsNothing);

    pending.complete(
      const Success(
        DealerPage(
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

  testWidgets('shows an empty state when there are no dealers', (tester) async {
    await pumpScreen(
      tester,
      _FakeDealerRepository(
        const Success(
          DealerPage(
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

    expect(find.text('Salon tapılmadı'), findsOneWidget);
  });

  testWidgets('shows an error state with retry on failure', (tester) async {
    await pumpScreen(
      tester,
      _FakeDealerRepository(const Failure(NetworkFailure())),
    );
    await tester.pumpAndSettle();

    expect(find.text('İnternet bağlantısı yoxdur'), findsOneWidget);
  });

  testWidgets(
    'renders dealer cards in a 2-column grid and navigates to the tapped dealer',
    (tester) async {
      const dealers = [
        DealerSummary(
          id: 1,
          companyName: 'Avtoline Motors',
          slug: 'avtoline-motors',
          verified: true,
        ),
        DealerSummary(
          id: 2,
          companyName: 'Nərgiz Motors',
          slug: 'nergiz-motors',
        ),
      ];
      await pumpScreen(
        tester,
        _FakeDealerRepository(
          const Success(
            DealerPage(
              items: dealers,
              page: 0,
              totalPages: 1,
              totalItems: 2,
              hasNextPage: false,
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.byType(DealerGridCard), findsNWidgets(2));
      final gridDelegate =
          tester.widget<SliverGrid>(find.byType(SliverGrid)).gridDelegate
              as SliverGridDelegateWithFixedCrossAxisCount;
      expect(gridDelegate.crossAxisCount, 2);
      expect(tester.takeException(), isNull);

      await tester.tap(find.text('Avtoline Motors'));
      await tester.pumpAndSettle();

      expect(find.text('dealer-page-avtoline-motors'), findsOneWidget);
    },
  );

  testWidgets('typing in the search field re-queries after a debounce', (
    tester,
  ) async {
    const dealer = DealerSummary(
      id: 1,
      companyName: 'Avtoline Motors',
      slug: 'avtoline-motors',
    );
    final repository = _FakeDealerRepository(
      const Success(
        DealerPage(
          items: [dealer],
          page: 0,
          totalPages: 1,
          totalItems: 1,
          hasNextPage: false,
        ),
      ),
    );
    await pumpScreen(tester, repository);
    await tester.pumpAndSettle();

    await tester.enterText(find.byType(TextField), 'avtoline');
    await tester.pump(const Duration(milliseconds: 400));
    await tester.pumpAndSettle();

    expect(repository.searches, [null, 'avtoline']);
  });
}

final class _FakeDealerRepository implements DealerRepository {
  _FakeDealerRepository(this._result);

  final Result<DealerPage> _result;
  final searches = <String?>[];

  @override
  Future<Result<DealerProfile>> getProfile(String slug) =>
      throw UnimplementedError();

  @override
  Future<Result<CatalogPage>> getDealerListings({
    required int dealerId,
    int page = 0,
    int size = 12,
  }) => throw UnimplementedError();

  @override
  Future<Result<DealerPage>> getDealers({
    String? search,
    int page = 0,
    int size = 12,
  }) async {
    searches.add(search);
    return _result;
  }
}

final class _StallingDealerRepository implements DealerRepository {
  _StallingDealerRepository(this._pending);

  final Completer<Result<DealerPage>> _pending;

  @override
  Future<Result<DealerProfile>> getProfile(String slug) =>
      throw UnimplementedError();

  @override
  Future<Result<CatalogPage>> getDealerListings({
    required int dealerId,
    int page = 0,
    int size = 12,
  }) => throw UnimplementedError();

  @override
  Future<Result<DealerPage>> getDealers({
    String? search,
    int page = 0,
    int size = 12,
  }) => _pending.future;
}
