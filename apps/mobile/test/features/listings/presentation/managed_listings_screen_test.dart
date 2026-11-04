import 'dart:async';

import 'package:avtoline_mobile/src/features/listings/domain/listing_price_assessment.dart';
import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/widgets/shimmer_box.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_management_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing_page.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_providers.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/managed_listings_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/managed_listings_screen.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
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
}
