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

/// Generic fuel-type options, used when a vehicle's own catalog profile
/// has none — same fallback web falls back to (`legacyFuelOptions`) so a
/// model with no cascade/variant data still has an answerable field
/// instead of leaving the (required) picker with nothing to pick.
const fallbackFuelTypes = [
  ListingCatalogOption(id: 'GASOLINE', name: 'Benzin'),
  ListingCatalogOption(id: 'DIESEL', name: 'Dizel'),
  ListingCatalogOption(id: 'ELECTRIC', name: 'Elektrik'),
  ListingCatalogOption(id: 'HYBRID', name: 'Hibrid'),
  ListingCatalogOption(id: 'PLUG_IN_HYBRID', name: 'Plug-in hibrid'),
  ListingCatalogOption(id: 'LPG', name: 'Qaz (LPG)'),
  ListingCatalogOption(id: 'CNG', name: 'CNG'),
];

/// Generic transmission options, same fallback role as [fallbackFuelTypes]
/// (web's `legacyTransmissionOptions`).
const fallbackTransmissions = [
  ListingCatalogOption(id: 'MANUAL', name: 'Mexaniki'),
  ListingCatalogOption(id: 'AUTOMATIC', name: 'Avtomat'),
  ListingCatalogOption(id: 'CVT', name: 'Variator'),
  ListingCatalogOption(id: 'SEMI_AUTOMATIC', name: 'Yarıavtomat'),
];

final class ListingVehicleProfile {
  const ListingVehicleProfile({
    this.years = const [],
    this.generations = const [],
    this.categories = const [],
    this.fuelTypes = const [],
    this.gears = const [],
    this.transmissions = const [],
    this.modifications = const [],
    this.seats = const [],
  });

  final List<int> years;
  final List<ListingCatalogOption> generations;
  final List<ListingCatalogOption> categories;
  final List<ListingCatalogOption> fuelTypes;
  final List<ListingCatalogOption> gears;
  final List<ListingCatalogOption> transmissions;
  final List<ListingCatalogOption> modifications;

  /// Valid seat counts for this vehicle — matches web's `profile.seats`,
  /// which feeds its own manual picker (separate from the modification's
  /// own auto-filled seat count; the user can still confirm/override it).
  final List<int> seats;

  /// True only before any profile has ever loaded for the current
  /// model/year — used to tell a genuine first load (nothing to show yet,
  /// a spinner is the only option) apart from a cascade re-fetch
  /// triggered by an auto-selected field (body type, generation, ...),
  /// where the previous profile's fields should stay on screen instead of
  /// being hidden behind a spinner for the round trip.
  bool get isEmpty =>
      years.isEmpty &&
      generations.isEmpty &&
      categories.isEmpty &&
      fuelTypes.isEmpty &&
      gears.isEmpty &&
      transmissions.isEmpty &&
      modifications.isEmpty &&
      seats.isEmpty;
}
