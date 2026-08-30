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
    this.hasShowroom = false,
    this.isOfficial = false,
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
  final bool hasShowroom;
  final bool isOfficial;
  final String? status;

  String get title =>
      [make, model].where((value) => value.isNotEmpty).join(' ');

  /// Mirrors web: Rəsmi = official + in stock; Sifarişlə = by-order (even if official).
  bool get showOfficialBadge => isOfficial && !availableByOrder;

  bool get showSalonBadge =>
      !isOfficial && hasShowroom && !availableByOrder;

  bool get showOrderBadge => availableByOrder;

  bool get isSold => status == 'SOLD';
}
