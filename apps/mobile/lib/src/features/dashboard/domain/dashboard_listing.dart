import 'package:avtoline_mobile/src/features/listings/domain/managed_listing.dart';

/// The dashboard overview's recent-listings row — same shape as
/// `ManagedListing` plus mileage, which the overview card also shows.
/// Reuses `ManagedListingStatus` rather than a second copy of the same
/// five-value status enum.
final class DashboardListing {
  const DashboardListing({
    required this.id,
    required this.make,
    required this.model,
    required this.status,
    this.year,
    this.price,
    this.currency,
    this.mileage,
    this.mileageUnit,
    this.primaryImageUrl,
  });

  final int id;
  final String make;
  final String model;
  final ManagedListingStatus status;
  final int? year;
  final num? price;
  final String? currency;
  final int? mileage;
  final String? mileageUnit;
  final String? primaryImageUrl;

  String get title =>
      [make, model].where((value) => value.isNotEmpty).join(' ');
}
