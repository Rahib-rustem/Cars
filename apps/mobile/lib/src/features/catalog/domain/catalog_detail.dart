import 'package:avtoline_mobile/src/features/catalog/domain/catalog_media.dart';

final class CatalogDetail {
  const CatalogDetail({
    required this.id,
    required this.make,
    required this.model,
    required this.media,
    this.year,
    this.price,
    this.currency,
    this.mileage,
    this.mileageUnit,
    this.color,
    this.fuelType,
    this.transmission,
    this.condition,
    this.bodyType,
    this.engineSize,
    this.horsepower,
    this.drivetrain,
    this.location,
    this.description,
    this.dealerName,
    this.dealerSlug,
    this.dealerVerified = false,
    this.slug,
  });

  final int id;
  final String make;
  final String model;
  final List<CatalogMedia> media;
  final int? year;
  final num? price;
  final String? currency;
  final int? mileage;
  final String? mileageUnit;
  final String? color;
  final String? fuelType;
  final String? transmission;
  final String? condition;
  final String? bodyType;
  final int? engineSize;
  final int? horsepower;
  final String? drivetrain;
  final String? location;
  final String? description;
  final String? dealerName;
  final String? dealerSlug;
  final bool dealerVerified;
  final String? slug;

  String get title =>
      [make, model].where((value) => value.isNotEmpty).join(' ');
}
