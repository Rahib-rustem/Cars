import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/listings/domain/listing_price_assessment.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_management_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing_page.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/managed_listings_controller.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_customs_preview.dart';

void main() {
  test('appends the next page without duplicating the first page', () async {
    final controller = ManagedListingsController(
      _Repository(),
      _ManagementRepository(),
    );

    await controller.load();
    await controller.loadMore();

    expect(controller.items.map((item) => item.id), [1, 2]);
    expect(controller.hasNextPage, isFalse);
    expect(controller.totalItems, 2);
  });

  test('successful lifecycle action reloads canonical listing state', () async {
    final repository = _Repository();
    final management = _ManagementRepository();
    final controller = ManagedListingsController(repository, management);

    await controller.load();
    final succeeded = await controller.markSold(1);

    expect(succeeded, isTrue);
    expect(management.soldIds, [1]);
    expect(repository.loadCount, 2);
    expect(controller.actionListingId, isNull);
  });

  test('bump reloads canonical listing state on success', () async {
    final repository = _Repository();
    final management = _ManagementRepository();
    final controller = ManagedListingsController(repository, management);

    await controller.load();
    final succeeded = await controller.bump(1);

    expect(succeeded, isTrue);
    expect(management.bumpedIds, [1]);
    expect(repository.loadCount, 2);
    expect(controller.actionListingId, isNull);
  });

  test('failed lifecycle action exposes failure without reloading', () async {
    final repository = _Repository();
    final management = _ManagementRepository(fail: true);
    final controller = ManagedListingsController(repository, management);

    await controller.load();
    final succeeded = await controller.delete(1);

    expect(succeeded, isFalse);
    expect(repository.loadCount, 1);
    expect(controller.failure, isA<NetworkFailure>());
    expect(controller.actionListingId, isNull);
  });
}

final class _Repository implements ListingRepository {
  int loadCount = 0;

  @override
  Future<Result<ListingDraft>> editDraft(int listingId) =>
      throw UnimplementedError();

  @override
  Future<Result<ManagedListingPage>> mine({int page = 0, int size = 20}) async {
    loadCount += 1;
    return Success(
      ManagedListingPage(
        items: [
          ManagedListing(
            id: page + 1,
            make: 'BMW',
            model: 'X5',
            status: ManagedListingStatus.active,
          ),
        ],
        page: page,
        totalItems: 2,
        hasNextPage: page == 0,
      ),
    );
  }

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

final class _ManagementRepository implements ListingManagementRepository {
  _ManagementRepository({this.fail = false});

  final bool fail;
  final List<int> soldIds = [];

  @override
  Future<Result<void>> markSold(int listingId) async {
    soldIds.add(listingId);
    return fail ? const Failure(NetworkFailure()) : const Success(null);
  }

  @override
  Future<Result<void>> delete(int listingId) async =>
      fail ? const Failure(NetworkFailure()) : const Success(null);

  final List<int> bumpedIds = [];

  @override
  Future<Result<DateTime>> bump(int listingId) async {
    bumpedIds.add(listingId);
    return fail
        ? const Failure(NetworkFailure())
        : Success(DateTime(2026, 1, 1));
  }
}
