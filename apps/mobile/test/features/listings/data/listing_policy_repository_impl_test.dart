import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_policy_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_policy_repository_impl.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_policy.dart';

void main() {
  test(
    'maps a complete showroom policy without client-side defaults',
    () async {
      final repository = ListingPolicyRepositoryImpl(
        _Remote(
          MobileListingPolicyResponse(
            sellerType: MobileListingPolicyResponseSellerTypeEnum.SHOWROOM,
            listingCreationAllowed: true,
            orderListingsEnabled: true,
            orderListingRequired: true,
            regularMinimumImages: 3,
            orderMinimumImages: 7,
            eligibleOrderMakes: const ['BMW'],
          ),
        ),
        const FailureMapper(),
      );

      final result = await repository.getPolicy();

      expect(result, isA<Success<ListingPolicy>>());
      final policy = (result as Success<ListingPolicy>).value;
      expect(policy.sellerType, ListingSellerType.showroom);
      expect(policy.minimumImages(availableByOrder: true), 7);
      expect(policy.isOrderEligible(' bmw '), isTrue);
    },
  );

  test('rejects incomplete policy instead of guessing permissions', () async {
    final repository = ListingPolicyRepositoryImpl(
      _Remote(MobileListingPolicyResponse()),
      const FailureMapper(),
    );

    expect(await repository.getPolicy(), isA<Failure<ListingPolicy>>());
  });
}

final class _Remote implements ListingPolicyRemoteDataSource {
  const _Remote(this.value);

  final MobileListingPolicyResponse value;

  @override
  Future<MobileListingPolicyResponse> getPolicy() async => value;
}
