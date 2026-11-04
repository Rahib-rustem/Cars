import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/features/catalog/domain/catalog_listing.dart';

/// Shared between [CatalogRepositoryImpl] and the favorites repository —
/// favorites are returned by the backend in the exact same
/// [MobileCatalogListingResponse] shape as the catalog grid, so both
/// render through the same [CatalogListing] domain model and card widget.
CatalogListing mapCatalogListing(MobileCatalogListingResponse source) {
  final id = source.id;
  if (id == null) throw const FormatException('Listing id is missing');
  return CatalogListing(
    id: id,
    make: source.make?.trim() ?? '',
    model: source.model?.trim() ?? '',
    year: source.year,
    price: source.price,
    currency: source.priceCurrency?.value,
    mileage: source.mileage,
    location: source.location,
    primaryImageUrl: source.primaryImageUrl,
    dealerName: source.dealerName,
    slug: source.slug,
    description: source.description,
    forParts: source.forParts ?? false,
    availableByOrder: source.availableByOrder ?? false,
    customsIncluded: source.customsIncluded,
    customsDutyEstimate: source.customsDutyEstimate,
    dealerVerified: source.dealerVerified ?? false,
    hasShowroom: source.hasShowroom ?? false,
    isOfficial: source.isOfficial ?? false,
    fuelType: source.fuelType,
    transmission: source.transmission,
    creditAvailable: source.creditAvailable ?? false,
    barterPossible: source.barterPossible ?? false,
    vinVerified: source.vinVerified ?? false,
    status: source.status,
    createdAt: source.createdAt,
  );
}
