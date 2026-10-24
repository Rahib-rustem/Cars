import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing_page.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_price_assessment.dart';

abstract interface class ListingRepository {
  Future<Result<ManagedListingPage>> mine({int page = 0, int size = 20});

  Future<Result<ListingDraft>> editDraft(int listingId);

  /// Advisory "is this price normal?" check while the form is filled in —
  /// the same server answer web's form shows; a failure means no warning.
  Future<Result<ListingPriceAssessment>> assessPrice(
    ListingPriceAssessmentQuery query,
  );

  Future<Result<CarResponse>> save({
    required CreateCarRequest request,
    required String submissionKey,
    int? listingId,
  });
}
