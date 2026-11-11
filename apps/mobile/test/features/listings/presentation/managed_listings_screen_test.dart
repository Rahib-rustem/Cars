import 'dart:async';

import 'package:avtoline_mobile/src/features/listings/domain/listing_price_assessment.dart';
import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/widgets/shimmer_box.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/listing_stats.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/domain/bulk_listing.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_management_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing_page.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_providers.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/managed_listings_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/managed_listings_screen.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart' hide BulkPriceChange;
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_customs_preview.dart';

void main() {
  Future<void> pumpScreen(
    WidgetTester tester,
    ManagedListingsController controller,
  ) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          managedListingsControllerProvider.overrideWith((ref) => controller),
        ],
        child: MaterialApp(
          locale: const Locale('az'),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: const ManagedListingsScreen(),
        ),
      ),
    );
  }

  testWidgets(
    'shows a content-shaped skeleton, not a bare spinner, while loading',
    (tester) async {
      final pending = Completer<Result<ManagedListingPage>>();
      final controller = ManagedListingsController(
        _StallingListingRepository(pending),
        _FakeManagementRepository(),
      )..load();
      await pumpScreen(tester, controller);
      await tester.pump();

      expect(find.byType(ShimmerBox), findsWidgets);
      expect(find.byType(CircularProgressIndicator), findsNothing);

      pending.complete(
        const Success(
          ManagedListingPage(
            items: [],
            page: 0,
            totalItems: 0,
            hasNextPage: false,
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.byType(ShimmerBox), findsNothing);
    },
  );

  testWidgets('shows an empty state when there are no listings', (
    tester,
  ) async {
    final controller = ManagedListingsController(
      _FakeListingRepository(
        const Success(
          ManagedListingPage(
            items: [],
            page: 0,
            totalItems: 0,
            hasNextPage: false,
          ),
        ),
      ),
      _FakeManagementRepository(),
    )..load();
    await pumpScreen(tester, controller);
    await tester.pumpAndSettle();

    expect(find.text('Hələ elanınız yoxdur.'), findsOneWidget);
  });

  testWidgets('shows an error state with retry on failure', (tester) async {
    final controller = ManagedListingsController(
      _FakeListingRepository(const Failure(NetworkFailure())),
      _FakeManagementRepository(),
    )..load();
    await pumpScreen(tester, controller);
    await tester.pumpAndSettle();

    expect(find.text('Elanlar yüklənmədi. Yenidən cəhd edin.'), findsOneWidget);
  });

  testWidgets('renders listing cards and their count', (tester) async {
    const listing = ManagedListing(
      id: 1,
      make: 'Toyota',
      model: 'Camry',
      status: ManagedListingStatus.active,
    );
    final controller = ManagedListingsController(
      _FakeListingRepository(
        const Success(
          ManagedListingPage(
            items: [listing],
            page: 0,
            totalItems: 1,
            hasNextPage: false,
          ),
        ),
      ),
      _FakeManagementRepository(),
    )..load();
    await pumpScreen(tester, controller);
    await tester.pumpAndSettle();

    expect(find.text('Toyota Camry'), findsOneWidget);
  });

  testWidgets('bumps an eligible listing and shows a success snackbar', (
    tester,
  ) async {
    final listing = ManagedListing(
      id: 1,
      make: 'Toyota',
      model: 'Camry',
      status: ManagedListingStatus.active,
      createdAt: DateTime.now().subtract(const Duration(days: 2)),
    );
    final management = _RecordingManagementRepository();
    final controller = ManagedListingsController(
      _FakeListingRepository(
        Success(
          ManagedListingPage(
            items: [listing],
            page: 0,
            totalItems: 1,
            hasNextPage: false,
          ),
        ),
      ),
      management,
    )..load();
    await pumpScreen(tester, controller);
    await tester.pumpAndSettle();

    expect(find.text('İrəli çək'), findsOneWidget);

    await tester.tap(find.text('İrəli çək'));
    await tester.pumpAndSettle();

    expect(management.bumpedIds, [1]);
    expect(find.text('Elan irəli çəkildi'), findsOneWidget);
  });

  testWidgets(
    'shows a disabled countdown instead of the bump action before the '
    'cooldown clears',
    (tester) async {
      final listing = ManagedListing(
        id: 1,
        make: 'Toyota',
        model: 'Camry',
        status: ManagedListingStatus.active,
        createdAt: DateTime.now().subtract(const Duration(hours: 1)),
      );
      final controller = ManagedListingsController(
        _FakeListingRepository(
          Success(
            ManagedListingPage(
              items: [listing],
              page: 0,
              totalItems: 1,
              hasNextPage: false,
            ),
          ),
        ),
        _RecordingManagementRepository(),
      )..load();
      await pumpScreen(tester, controller);
      await tester.pumpAndSettle();

      expect(find.text('İrəli çək'), findsNothing);
      expect(find.textContaining('-də yenidən'), findsOneWidget);
    },
  );

  ManagedListing dealerListing(int id, ManagedListingStatus status) => ManagedListing(
    id: id,
    make: 'Kia',
    model: 'M$id',
    year: 2020,
    price: 20000,
    currency: 'USD',
    status: status,
    createdAt: DateTime.now().subtract(const Duration(days: 2)),
    stats30d: ListingStatsTotals.zero,
  );

  Future<(ManagedListingsController, _RecordingManagementRepository)> pumpDealer(
    WidgetTester tester,
    List<ManagedListing> items,
  ) async {
    tester.view.physicalSize = const Size(420, 2400);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final management = _RecordingManagementRepository();
    final controller = ManagedListingsController(
      _FakeListingRepository(
        Success(ManagedListingPage(items: items, page: 0, totalItems: items.length, hasNextPage: false)),
      ),
      management,
    )..load();
    await pumpScreen(tester, controller);
    await tester.pumpAndSettle();
    return (controller, management);
  }

  testWidgets('long-press starts selection; the bulk bar runs one call; failures are listed by name', (
    tester,
  ) async {
    final (_, management) = await pumpDealer(tester, [
      dealerListing(1, ManagedListingStatus.active),
      dealerListing(2, ManagedListingStatus.pendingReview),
    ]);

    await tester.longPress(find.text('Kia M1'));
    await tester.pumpAndSettle();
    expect(find.text('1 seçildi'), findsOneWidget);
    await tester.tap(find.byKey(const Key('managedListingSelect-2')));
    await tester.pumpAndSettle();
    expect(find.text('2 seçildi'), findsOneWidget);

    await tester.tap(find.descendant(of: find.byKey(const Key('bulkBar')), matching: find.text('Satıldı')));
    await tester.pumpAndSettle();

    expect(management.bulkCalls.single.$1, BulkListingAction.markSold);
    expect(management.bulkCalls.single.$2.toSet(), {1, 2});
    expect(find.byKey(const Key('bulkFailures')), findsOneWidget);
    expect(find.textContaining('Kia M2 2020: əməliyyat elanın indiki statusuna uyğun deyil'), findsOneWidget);
  });

  testWidgets('an expired listing can be reactivated and marked sold, like on web', (
    tester,
  ) async {
    final listing = ManagedListing(
      id: 4,
      make: 'Kia',
      model: 'Rio',
      status: ManagedListingStatus.expired,
      createdAt: DateTime.now().subtract(const Duration(days: 40)),
    );
    final management = _RecordingManagementRepository();
    final controller = ManagedListingsController(
      _FakeListingRepository(
        Success(
          ManagedListingPage(
            items: [listing],
            page: 0,
            totalItems: 1,
            hasNextPage: false,
          ),
        ),
      ),
      management,
    )..load();
    await pumpScreen(tester, controller);
    await tester.pumpAndSettle();

    expect(find.text('Satıldı kimi işarələ'), findsOneWidget);
    expect(find.text('İrəli çək'), findsNothing);

    await tester.tap(find.text('Yenidən aktivləşdir'));
    await tester.pumpAndSettle();

    expect(management.bumpedIds, [4]);
    expect(find.text('Elan yenidən aktivləşdirildi'), findsOneWidget);
  });

  testWidgets('a draft card: hint and "add photos and publish", no sold/bump', (tester) async {
    await pumpDealer(tester, [dealerListing(5, ManagedListingStatus.draft)]);

    expect(find.text('Qaralama'), findsOneWidget);
    expect(find.text('Qaralama — hələ heç kim görmür.'), findsOneWidget);
    expect(find.byKey(const Key('managedListingPublishDraft')), findsOneWidget);
    expect(find.text('İrəli çək'), findsNothing);
  });

  testWidgets('dealer list shows where bulk upload lives', (tester) async {
    await pumpDealer(tester, [dealerListing(1, ManagedListingStatus.active)]);
    expect(find.textContaining('Toplu yükləmə (Excel/CSV) kompüterdən'), findsOneWidget);
  });
}

final class _StallingListingRepository implements ListingRepository {
  _StallingListingRepository(this._pending);

  final Completer<Result<ManagedListingPage>> _pending;

  @override
  Future<Result<ManagedListingPage>> mine({int page = 0, int size = 20}) =>
      _pending.future;

  @override
  Future<Result<ListingDraft>> editDraft(int listingId) =>
      throw UnimplementedError();

  @override
  Future<Result<CarResponse>> save({
    required CreateCarRequest request,
    required String submissionKey,
    int? listingId,
  }) => throw UnimplementedError();

  @override
  Future<Result<ListingCustomsPreview>> customsPreview(
    ListingCustomsQuery query,
  ) async => const Success(ListingCustomsPreview(totalAzn: 11000));

  @override
  Future<Result<ListingPriceAssessment>> assessPrice(
    ListingPriceAssessmentQuery query,
  ) async =>
      const Success(ListingPriceAssessment(available: false, outlier: false));
}

final class _FakeListingRepository implements ListingRepository {
  _FakeListingRepository(this._page);

  final Result<ManagedListingPage> _page;

  @override
  Future<Result<ManagedListingPage>> mine({
    int page = 0,
    int size = 20,
  }) async => _page;

  @override
  Future<Result<ListingDraft>> editDraft(int listingId) =>
      throw UnimplementedError();

  @override
  Future<Result<CarResponse>> save({
    required CreateCarRequest request,
    required String submissionKey,
    int? listingId,
  }) => throw UnimplementedError();

  @override
  Future<Result<ListingCustomsPreview>> customsPreview(
    ListingCustomsQuery query,
  ) async => const Success(ListingCustomsPreview(totalAzn: 11000));

  @override
  Future<Result<ListingPriceAssessment>> assessPrice(
    ListingPriceAssessmentQuery query,
  ) async =>
      const Success(ListingPriceAssessment(available: false, outlier: false));
}

final class _FakeManagementRepository implements ListingManagementRepository {
  @override
  Future<Result<void>> markSold(int listingId) async => const Success(null);

  @override
  Future<Result<void>> delete(int listingId) async => const Success(null);

  @override
  Future<Result<DateTime>> bump(int listingId) async => Success(DateTime.now());

  @override
  Future<Result<BulkListingOutcome>> bulk(
    BulkListingAction action,
    List<int> ids, {
    BulkPriceChange? price,
  }) async => Success(BulkListingOutcome(okCount: ids.length, failures: const []));
}

final class _RecordingManagementRepository
    implements ListingManagementRepository {
  final List<int> bumpedIds = [];

  @override
  Future<Result<void>> markSold(int listingId) async => const Success(null);

  @override
  Future<Result<void>> delete(int listingId) async => const Success(null);

  @override
  Future<Result<DateTime>> bump(int listingId) async {
    bumpedIds.add(listingId);
    return Success(DateTime.now());
  }

  final List<(BulkListingAction, List<int>)> bulkCalls = [];

  @override
  Future<Result<BulkListingOutcome>> bulk(
    BulkListingAction action,
    List<int> ids, {
    BulkPriceChange? price,
  }) async {
    bulkCalls.add((action, ids));
    return Success(
      BulkListingOutcome(
        okCount: ids.length - 1,
        failures: [BulkListingFailure(listingId: ids.last, code: 'listing.bulk_not_applicable')],
      ),
    );
  }
}
