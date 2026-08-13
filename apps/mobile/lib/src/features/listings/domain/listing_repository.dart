import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/core/result/result.dart';

abstract interface class ListingRepository {
  Future<Result<CarResponse>> save({
    required CreateCarRequest request,
    required String submissionKey,
    int? listingId,
  });
}
