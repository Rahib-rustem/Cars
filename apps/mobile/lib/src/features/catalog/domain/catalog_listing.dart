final class CatalogListing {
  const CatalogListing({
    required this.id,
    required this.make,
    required this.model,
    this.year,
    this.price,
    this.currency,
    this.mileage,
    this.location,
    this.primaryImageUrl,
    this.dealerName,
    this.slug,
    this.description,
    this.forParts = false,
    this.availableByOrder = false,
    this.dealerVerified = false,
    this.status,
  });

  final int id;
  final String make;
  final String model;
  final int? year;
  final num? price;
  final String? currency;
  final int? mileage;
  final String? location;
  final String? primaryImageUrl;
  final String? dealerName;
  final String? slug;
  final String? description;
  final bool forParts;
  final bool availableByOrder;
  final bool dealerVerified;
  final String? status;

  String get title =>
      [make, model].where((value) => value.isNotEmpty).join(' ');

  /// Mirrors web's isSalonBadgeActive: a verified dealer's Salon badge is
  /// suppressed on order (Sifarişlə) listings — the two labels are mutually
  /// exclusive on a card, never shown together.
  bool get showSalonBadge => dealerVerified && !availableByOrder;

  bool get isSold => status == 'SOLD';
}
