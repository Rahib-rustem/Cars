import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';

final class ListingVehicleProfileQuery {
  const ListingVehicleProfileQuery({
    required this.makeId,
    required this.modelId,
    this.modelName,
    this.year,
    this.generationId,
    this.categoryId,
    this.fuelTypeId,
    this.gearId,
    this.transmissionId,
  });

  final String makeId;
  final String modelId;
  final String? modelName;
  final int? year;
  final String? generationId;
  final String? categoryId;
  final String? fuelTypeId;
  final String? gearId;
  final String? transmissionId;
}

final class ListingVehicleProfile {
  const ListingVehicleProfile({
    this.years = const [],
    this.generations = const [],
    this.categories = const [],
    this.fuelTypes = const [],
    this.gears = const [],
    this.transmissions = const [],
    this.modifications = const [],
  });

  final List<int> years;
  final List<ListingCatalogOption> generations;
  final List<ListingCatalogOption> categories;
  final List<ListingCatalogOption> fuelTypes;
  final List<ListingCatalogOption> gears;
  final List<ListingCatalogOption> transmissions;
  final List<ListingCatalogOption> modifications;
}
