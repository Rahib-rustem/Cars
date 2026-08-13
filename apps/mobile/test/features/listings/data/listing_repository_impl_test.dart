import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_repository_impl.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing.dart';

void main() {
  test('maps paged owner listings and moderation status', () async {
    final repository = ListingRepositoryImpl(
      _Remote(
        MobileListingPageResponse(
          page: 1,
          totalItems: 21,
          hasNextPage: false,
          items: [
            CarResponse(
              id: 7,
              make: 'BMW',
              model: 'X5',
              status: CarResponseStatusEnum.REJECTED,
              rejectionReason: 'Şəkillər aydın deyil',
            ),
          ],
        ),
      ),
      const FailureMapper(),
    );

    final result = await repository.mine(page: 1);

    final page = (result as Success).value;
    expect(page.page, 1);
    expect(page.totalItems, 21);
    expect(page.items.single.status, ManagedListingStatus.rejected);
    expect(page.items.single.rejectionReason, 'Şəkillər aydın deyil');
  });
}

final class _Remote implements ListingRemoteDataSource {
  const _Remote(this.response);

  final MobileListingPageResponse response;

  @override
  Future<MobileListingPageResponse> mine({
    required int page,
    required int size,
  }) async => response;

  @override
  Future<CarResponse> create(CreateCarRequest request, String submissionKey) =>
      throw UnimplementedError();

  @override
  Future<CarResponse> update(int id, CreateCarRequest request) =>
      throw UnimplementedError();
}
