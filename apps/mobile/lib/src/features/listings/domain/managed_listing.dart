enum ManagedListingStatus { pendingReview, active, sold, rejected, archived }

final class ManagedListing {
  const ManagedListing({
    required this.id,
    required this.make,
    required this.model,
    required this.status,
    this.year,
    this.price,
    this.currency,
    this.primaryImageUrl,
    this.rejectionReason,
  });

  final int id;
  final String make;
  final String model;
  final ManagedListingStatus status;
  final int? year;
  final num? price;
  final String? currency;
  final String? primaryImageUrl;
  final String? rejectionReason;

  String get title =>
      [make, model].where((value) => value.isNotEmpty).join(' ');
}
