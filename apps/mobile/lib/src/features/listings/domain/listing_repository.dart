import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing_page.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';

abstract interface class ListingRepository {
  Future<Result<ManagedListingPage>> mine({int page = 0, int size = 20});

  Future<Result<ListingDraft>> editDraft(int listingId);

  Future<Result<CarResponse>> save({
    required CreateCarRequest request,
    required String submissionKey,
    int? listingId,
  });
}
