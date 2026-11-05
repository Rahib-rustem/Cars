import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dashboard_listing.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dashboard_repository.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dealer_stats.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/listing_stats.dart';
import 'package:avtoline_mobile/src/features/dashboard/presentation/dashboard_providers.dart';
import 'package:avtoline_mobile/src/features/dashboard/presentation/listing_stats_screen.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';

/// Same content as web's ListingStatsView.
void main() {
  Future<void> pump(WidgetTester tester, _FakeRepository repository) async {
    tester.view.physicalSize = const Size(420, 2600);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(
      ProviderScope(
        overrides: [dashboardRepositoryProvider.overrideWithValue(repository)],
        child: MaterialApp(
          locale: const Locale('az'),
          theme: AppTheme.light(),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: const ListingStatsScreen(listingId: 7),
        ),
      ),
    );
    await tester.pumpAndSettle();
  }

  ListingDayStats day(int d, int views, int phones) => ListingDayStats(
    day: DateTime(2026, 11, d),
    totals: ListingStatsTotals(
      views: views,
      phoneReveals: phones,
      favorites: 0,
      inquiries: 0,
    ),
  );

  ListingDailyStats data(List<ListingDayStats> days) => ListingDailyStats(
    carId: 7,
    carTitle: 'Kia Sportage 2021',
    days: days,
    totals: ListingStatsTotals(
      views: days.fold(0, (n, d) => n + d.totals.views),
      phoneReveals: days.fold(0, (n, d) => n + d.totals.phoneReveals),
      favorites: 0,
      inquiries: 0,
    ),
  );

  testWidgets('title, totals, chart and a newest-first day list', (tester) async {
    final repository = _FakeRepository([
      Success(data([day(3, 4, 1), day(4, 10, 2), day(5, 1, 0)])),
    ]);
    await pump(tester, repository);

    expect(find.text('Kia Sportage 2021'), findsOneWidget);
    expect(
      tester.widget<Text>(find.byKey(const Key('listingTotal-views'))).data,
      '15',
    );
    expect(find.byKey(const Key('listingStatsChart')), findsOneWidget);
    expect(repository.daysAsked, [30]);
    final first = tester.getTopLeft(find.text('05.11.2026')).dy;
    final last = tester.getTopLeft(find.text('03.11.2026')).dy;
    expect(first, lessThan(last));
  });

  testWidgets('no activity → explanation, no chart', (tester) async {
    await pump(tester, _FakeRepository([Success(data([day(5, 0, 0)]))]));

    expect(find.byKey(const Key('listingStatsEmpty')), findsOneWidget);
    expect(find.byKey(const Key('listingStatsChart')), findsNothing);
  });

  testWidgets('90 days asks the server for 90', (tester) async {
    final repository = _FakeRepository([
      Success(data([day(5, 1, 0)])),
      Success(data([day(5, 1, 0)])),
    ]);
    await pump(tester, repository);

    await tester.tap(find.text('Son 90 gün'));
    await tester.pumpAndSettle();

    expect(repository.daysAsked, [30, 90]);
  });

  testWidgets('a failure shows its cause and retries', (tester) async {
    final repository = _FakeRepository([
      const Failure(ServerFailure(code: 'car.not_found', statusCode: 404)),
      Success(data([day(5, 2, 0)])),
    ]);
    await pump(tester, repository);

    expect(find.text('Statistika yüklənmədi: car.not_found'), findsOneWidget);
    await tester.tap(find.text('Yenidən yoxla'));
    await tester.pumpAndSettle();
    expect(
      tester.widget<Text>(find.byKey(const Key('listingTotal-views'))).data,
      '2',
    );
  });

  test('niceMax rounds the scale top like web', () {
    expect(niceMax(0), 4);
    expect(niceMax(13), 20);
    expect(niceMax(170), 200);
    expect(niceMax(4100), 8000);
  });
}

final class _FakeRepository implements DashboardRepository {
  _FakeRepository(this._answers);

  final List<Result<ListingDailyStats>> _answers;
  final List<int> daysAsked = [];

  @override
  Future<Result<ListingDailyStats>> getListingStats(
    int id, {
    int days = 30,
  }) async {
    daysAsked.add(days);
    return _answers.removeAt(0);
  }

  @override
  Future<Result<DealerStats>> getStats({StatsPeriod period = StatsPeriod.d7}) =>
      throw UnimplementedError();

  @override
  Future<Result<List<DashboardListing>>> getRecentListings() =>
      throw UnimplementedError();

  @override
  Future<Result<List<InquiryThread>>> getRecentInquiries() =>
      throw UnimplementedError();
}
