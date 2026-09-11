import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';

final class ListingVehicleSelection {
  const ListingVehicleSelection({
    this.generationId,
    this.generationName,
    this.categoryId,
    this.categoryName,
    this.fuelTypeId,
    this.fuelTypeName,
    this.gearId,
    this.gearName,
    this.transmissionId,
    this.transmissionName,
    this.modificationId,
    this.modificationName,
    this.engineSize = '',
    this.horsepower = '',
  });

  final String? generationId;
  final String? generationName;
  final String? categoryId;
  final String? categoryName;
  final String? fuelTypeId;
  final String? fuelTypeName;
  final String? gearId;
  final String? gearName;
  final String? transmissionId;
  final String? transmissionName;
  final String? modificationId;
  final String? modificationName;

  /// Litres, as typed (e.g. "2.0") — converted to cc for the backend at
  /// submit time. Optional and free-entry, same as web's fallback path for
  /// models without full variant data; unlike the id-cascade fields above,
  /// it's never reset by an earlier field changing.
  final String engineSize;
  final String horsepower;

  // Cascade order matches web's field sequence (body type, then
  // generation, then fuel/drivetrain/transmission/modification): each
  // select* keeps everything earlier in that order and resets whatever
  // comes after it, since those choices no longer necessarily apply.
  ListingVehicleSelection selectCategory(ListingCatalogOption? value) =>
      ListingVehicleSelection(
        categoryId: value?.id,
        categoryName: value?.name,
        engineSize: engineSize,
        horsepower: horsepower,
      );

  ListingVehicleSelection selectGeneration(ListingCatalogOption? value) =>
      ListingVehicleSelection(
        categoryId: categoryId,
        categoryName: categoryName,
        generationId: value?.id,
        generationName: value?.name,
        engineSize: engineSize,
        horsepower: horsepower,
      );

  ListingVehicleSelection selectFuelType(ListingCatalogOption? value) =>
      ListingVehicleSelection(
        generationId: generationId,
        generationName: generationName,
        categoryId: categoryId,
        categoryName: categoryName,
        fuelTypeId: value?.id,
        fuelTypeName: value?.name,
        engineSize: engineSize,
        horsepower: horsepower,
      );

  ListingVehicleSelection selectGear(ListingCatalogOption? value) =>
      ListingVehicleSelection(
        generationId: generationId,
        generationName: generationName,
        categoryId: categoryId,
        categoryName: categoryName,
        fuelTypeId: fuelTypeId,
        fuelTypeName: fuelTypeName,
        gearId: value?.id,
        gearName: value?.name,
        engineSize: engineSize,
        horsepower: horsepower,
      );

  ListingVehicleSelection selectTransmission(ListingCatalogOption? value) =>
      ListingVehicleSelection(
        generationId: generationId,
        generationName: generationName,
        categoryId: categoryId,
        categoryName: categoryName,
        fuelTypeId: fuelTypeId,
        fuelTypeName: fuelTypeName,
        gearId: gearId,
        gearName: gearName,
        transmissionId: value?.id,
        transmissionName: value?.name,
        engineSize: engineSize,
        horsepower: horsepower,
      );

  // Auto-fills engine size/horsepower from the picked trim's own data —
  // matches web's ModificationPicker.onChange exactly (`mod.engineCapacityLiters
  // != null ? String(...) : form.engineSize`): overwrite with the
  // modification's own value whenever it has one, otherwise keep whatever
  // was there before (a manually-typed guess, or nothing). A modification
  // with no structured spec data at all (id/name only) leaves both fields
  // untouched, same as web falling back to `form.engineSize`.
  ListingVehicleSelection selectModification(ListingCatalogOption? value) =>
      ListingVehicleSelection(
        generationId: generationId,
        generationName: generationName,
        categoryId: categoryId,
        categoryName: categoryName,
        fuelTypeId: fuelTypeId,
        fuelTypeName: fuelTypeName,
        gearId: gearId,
        gearName: gearName,
        transmissionId: transmissionId,
        transmissionName: transmissionName,
        modificationId: value?.id,
        modificationName: value?.name,
        engineSize: value?.engineCapacityLiters != null
            ? formatLiters(value!.engineCapacityLiters!)
            : engineSize,
        horsepower: value?.powerHp != null
            ? value!.powerHp.toString()
            : horsepower,
      );

  ListingVehicleSelection updateEngineSize(String value) =>
      ListingVehicleSelection(
        generationId: generationId,
        generationName: generationName,
        categoryId: categoryId,
        categoryName: categoryName,
        fuelTypeId: fuelTypeId,
        fuelTypeName: fuelTypeName,
        gearId: gearId,
        gearName: gearName,
        transmissionId: transmissionId,
        transmissionName: transmissionName,
        modificationId: modificationId,
        modificationName: modificationName,
        engineSize: value,
        horsepower: horsepower,
      );

  ListingVehicleSelection updateHorsepower(String value) =>
      ListingVehicleSelection(
        generationId: generationId,
        generationName: generationName,
        categoryId: categoryId,
        categoryName: categoryName,
        fuelTypeId: fuelTypeId,
        fuelTypeName: fuelTypeName,
        gearId: gearId,
        gearName: gearName,
        transmissionId: transmissionId,
        transmissionName: transmissionName,
        modificationId: modificationId,
        modificationName: modificationName,
        engineSize: engineSize,
        horsepower: value,
      );

  Map<String, Object?> toJson() => {
    'generationId': generationId,
    'generationName': generationName,
    'categoryId': categoryId,
    'categoryName': categoryName,
    'fuelTypeId': fuelTypeId,
    'fuelTypeName': fuelTypeName,
    'gearId': gearId,
    'gearName': gearName,
    'transmissionId': transmissionId,
    'transmissionName': transmissionName,
    'modificationId': modificationId,
    'modificationName': modificationName,
    'engineSize': engineSize,
    'horsepower': horsepower,
  };

  factory ListingVehicleSelection.fromJson(Map<String, Object?> json) =>
      ListingVehicleSelection(
        generationId: json['generationId'] as String?,
        generationName: json['generationName'] as String?,
        categoryId: json['categoryId'] as String?,
        categoryName: json['categoryName'] as String?,
        fuelTypeId: json['fuelTypeId'] as String?,
        fuelTypeName: json['fuelTypeName'] as String?,
        gearId: json['gearId'] as String?,
        gearName: json['gearName'] as String?,
        transmissionId: json['transmissionId'] as String?,
        transmissionName: json['transmissionName'] as String?,
        modificationId: json['modificationId'] as String?,
        modificationName: json['modificationName'] as String?,
        engineSize: json['engineSize'] as String? ?? '',
        horsepower: json['horsepower'] as String? ?? '',
      );
}

/// Renders a modification's engine size the way web's `ccToLiters`/
/// `String(mod.engineCapacityLiters)` does: no trailing ".0" for a whole
/// number (`2` not `2.0`), one decimal place otherwise (`2.5`) — matches
/// what the free-entry engine-size field expects a user to have typed by
/// hand, so an auto-filled value reads exactly like a manually-typed one.
String formatLiters(double liters) =>
    liters == liters.roundToDouble()
        ? liters.toStringAsFixed(0)
        : liters.toStringAsFixed(1);
