import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_policy_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_policy.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_policy_repository.dart';

final class ListingPolicyRepositoryImpl implements ListingPolicyRepository {
  const ListingPolicyRepositoryImpl(this._remote, this._failureMapper);

  final ListingPolicyRemoteDataSource _remote;
  final FailureMapper _failureMapper;

  @override
  Future<Result<ListingPolicy>> getPolicy() async {
    try {
      final value = await _remote.getPolicy();
      final sellerType = switch (value.sellerType) {
        MobileListingPolicyResponseSellerTypeEnum.PERSONAL =>
          ListingSellerType.personal,
        MobileListingPolicyResponseSellerTypeEnum.SHOWROOM =>
          ListingSellerType.showroom,
        MobileListingPolicyResponseSellerTypeEnum.IMPORTER =>
          ListingSellerType.importer,
        _ => throw const FormatException('Incomplete listing policy'),
      };
      final regularMinimum = value.regularMinimumImages;
      final orderMinimum = value.orderMinimumImages;
      if (value.listingCreationAllowed == null ||
          value.orderListingsEnabled == null ||
          value.orderListingRequired == null ||
          regularMinimum == null ||
          regularMinimum < 1 ||
          orderMinimum == null ||
          orderMinimum < regularMinimum) {
        throw const FormatException('Incomplete listing policy');
      }
      return Success(
        ListingPolicy(
          sellerType: sellerType,
          listingCreationAllowed: value.listingCreationAllowed!,
          orderListingsEnabled: value.orderListingsEnabled!,
          orderListingRequired: value.orderListingRequired!,
          regularMinimumImages: regularMinimum,
          orderMinimumImages: orderMinimum,
          eligibleOrderMakes: List.unmodifiable(
            value.eligibleOrderMakes ?? const [],
          ),
        ),
      );
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }
}
