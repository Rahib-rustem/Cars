import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_policy.dart';

abstract interface class ListingPolicyRepository {
  Future<Result<ListingPolicy>> getPolicy();
}
