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

  // Cascade order matches web's field sequence (body type, then
  // generation, then fuel/drivetrain/transmission/modification): each
  // select* keeps everything earlier in that order and resets whatever
  // comes after it, since those choices no longer necessarily apply.
  ListingVehicleSelection selectCategory(ListingCatalogOption? value) =>
      ListingVehicleSelection(categoryId: value?.id, categoryName: value?.name);

  ListingVehicleSelection selectGeneration(ListingCatalogOption? value) =>
      ListingVehicleSelection(
        categoryId: categoryId,
        categoryName: categoryName,
        generationId: value?.id,
        generationName: value?.name,
      );

  ListingVehicleSelection selectFuelType(ListingCatalogOption? value) =>
      ListingVehicleSelection(
        generationId: generationId,
        generationName: generationName,
        categoryId: categoryId,
        categoryName: categoryName,
        fuelTypeId: value?.id,
        fuelTypeName: value?.name,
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
      );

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
      );
}
