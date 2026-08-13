import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing_page.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/managed_listings_controller.dart';

void main() {
  test('appends the next page without duplicating the first page', () async {
    final controller = ManagedListingsController(const _Repository());

    await controller.load();
    await controller.loadMore();

    expect(controller.items.map((item) => item.id), [1, 2]);
    expect(controller.hasNextPage, isFalse);
    expect(controller.totalItems, 2);
  });
}

final class _Repository implements ListingRepository {
  const _Repository();

  @override
  Future<Result<ListingDraft>> editDraft(int listingId) =>
      throw UnimplementedError();

  @override
  Future<Result<ManagedListingPage>> mine({
    int page = 0,
    int size = 20,
  }) async => Success(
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

  @override
  Future<Result<CarResponse>> save({
    required CreateCarRequest request,
    required String submissionKey,
    int? listingId,
  }) => throw UnimplementedError();
}
