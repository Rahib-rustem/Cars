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

  String get title =>
      [make, model].where((value) => value.isNotEmpty).join(' ');
}
