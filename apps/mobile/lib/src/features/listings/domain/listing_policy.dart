enum ListingSellerType { personal, showroom, importer }

final class ListingPolicy {
  const ListingPolicy({
    required this.sellerType,
    required this.listingCreationAllowed,
    required this.orderListingsEnabled,
    required this.orderListingRequired,
    required this.regularMinimumImages,
    required this.orderMinimumImages,
    required this.eligibleOrderMakes,
  });

  static const personal = ListingPolicy(
    sellerType: ListingSellerType.personal,
    listingCreationAllowed: true,
    orderListingsEnabled: false,
    orderListingRequired: false,
    regularMinimumImages: 3,
    orderMinimumImages: 7,
    eligibleOrderMakes: [],
  );

  final ListingSellerType sellerType;
  final bool listingCreationAllowed;
  final bool orderListingsEnabled;
  final bool orderListingRequired;
  final int regularMinimumImages;
  final int orderMinimumImages;
  final List<String> eligibleOrderMakes;

  bool isOrderEligible(String? make) =>
      make != null &&
      eligibleOrderMakes.any(
        (value) => value.trim().toLowerCase() == make.trim().toLowerCase(),
      );

  int minimumImages({required bool availableByOrder}) =>
      availableByOrder ? orderMinimumImages : regularMinimumImages;
}
