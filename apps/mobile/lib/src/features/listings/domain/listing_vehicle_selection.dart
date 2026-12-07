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
    this.batteryCapacity = '',
    this.doors = '',
    this.seats = '',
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

  /// kWh, as typed (e.g. "75.5") — free-entry, matches web's battery
  /// capacity field. Only ever shown for ELECTRIC/PLUG_IN_HYBRID fuel
  /// types (see ListingVehicleSection), but kept here unconditionally like
  /// [engineSize]/[horsepower] so a value already typed survives an
  /// unrelated field changing, and clears itself out naturally if the user
  /// switches away from an electric fuel type and never looks at it again
  /// (the field simply isn't shown, and nothing sends an empty string over
  /// a real one).
  final String batteryCapacity;

  /// The picked modification's own door count — matches web, never shown
  /// as its own field, only ever set via [selectModification]'s auto-fill.
  final String doors;

  /// Seat count — either the modification's own auto-filled value, or a
  /// manual pick from the profile's own seat-count list (see
  /// [selectSeats]/[ListingVehicleProfile.seats]), matching web offering
  /// both: the user can confirm or override what the modification set.
  final String seats;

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
        batteryCapacity: batteryCapacity,
        doors: doors,
        seats: seats,
      );

  ListingVehicleSelection selectGeneration(ListingCatalogOption? value) =>
      ListingVehicleSelection(
        categoryId: categoryId,
        categoryName: categoryName,
        generationId: value?.id,
        generationName: value?.name,
        engineSize: engineSize,
        horsepower: horsepower,
        batteryCapacity: batteryCapacity,
        doors: doors,
        seats: seats,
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
        batteryCapacity: batteryCapacity,
        doors: doors,
        seats: seats,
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
        batteryCapacity: batteryCapacity,
        doors: doors,
        seats: seats,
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
        batteryCapacity: batteryCapacity,
        doors: doors,
        seats: seats,
      );

  // Auto-fills engine size/horsepower/doors/seats from the picked trim's
  // own data — matches web's ModificationPicker.onChange exactly
  // (`mod.engineCapacityLiters != null ? String(...) : form.engineSize`):
  // overwrite with the modification's own value whenever it has one,
  // otherwise keep whatever was there before (a manually-typed/picked
  // value, or nothing). A modification with no structured spec data at
  // all (id/name only) leaves all four fields untouched, same as web
  // falling back to `form.<field>`.
  //
  // An explicit clear (value == null) is different from that "switched to
  // a spec-less modification" case: there, keeping the old value is a
  // reasonable fallback so the field isn't emptied out from under the
  // user; here, the user just removed the very modification that engine
  // size/horsepower/doors came from, so keeping them left mobile's
  // free-entry engine/hp boxes (see ListingVehicleSection's
  // modificationAnswered gate) rendering as an *editable input that
  // already has a value in it* — reading as still-confirmed API data,
  // when it's really an orphaned leftover with nothing backing it
  // anymore. Seats is left alone: unlike these three, it has its own
  // always-available picker the user can independently override (see
  // selectSeats), so it isn't "orphaned" the same way.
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
        engineSize: value == null
            ? ''
            : (value.engineCapacityLiters != null
                  ? formatLiters(value.engineCapacityLiters!)
                  : engineSize),
        horsepower: value == null
            ? ''
            : (value.powerHp != null ? value.powerHp.toString() : horsepower),
        batteryCapacity: batteryCapacity,
        // Doors only from the picked modification, as on the source: the count is part
        // of the body name ("Hetçbek, 5 qapı"); a body without one (Sedan…) has none.
        doors: value?.doors?.toString() ?? '',
        seats: _seatsAfterModificationPick(value, seats),
      );

  // Web's `seatsAfterModificationPick`: the modification's only seat count
  // is filled in; with several (the source offers 7 or 8) the field is left
  // empty so the seller picks one, as on the source, instead of guessing
  // the first; a modification without any seat data — or a clear — keeps
  // the current value.
  static String _seatsAfterModificationPick(
    ListingCatalogOption? value,
    String current,
  ) {
    if (value == null) return current;
    final choices = value.seatChoices;
    if (choices.length == 1) return choices.first.toString();
    if (choices.length > 1) return '';
    return current;
  }

  /// Manual seat-count pick from [ListingVehicleProfile.seats] — matches
  /// web's own seats picker, which stays available even after a
  /// modification has already set one, so the user can override it.
  ListingVehicleSelection selectSeats(ListingCatalogOption? value) =>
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
        horsepower: horsepower,
        batteryCapacity: batteryCapacity,
        doors: doors,
        seats: value?.name ?? '',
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
        batteryCapacity: batteryCapacity,
        doors: doors,
        seats: seats,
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
        batteryCapacity: batteryCapacity,
        doors: doors,
        seats: seats,
      );

  /// kWh free-entry counterpart to [updateEngineSize]/[updateHorsepower] —
  /// only ever called while the field is shown (ELECTRIC/PLUG_IN_HYBRID
  /// fuel type), same gating web applies before rendering its own battery
  /// capacity input.
  ListingVehicleSelection updateBatteryCapacity(String value) =>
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
        horsepower: horsepower,
        batteryCapacity: value,
        doors: doors,
        seats: seats,
      );

  /// Plain carry-forward setter for [doors]/[seats], used by
  /// [ListingFormController]'s cascade reconciliation to restore whatever
  /// the caller already had — mirrors [updateEngineSize]/[updateHorsepower].
  ListingVehicleSelection updateDoors(String value) => ListingVehicleSelection(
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
    horsepower: horsepower,
    batteryCapacity: batteryCapacity,
    doors: value,
    seats: seats,
  );

  ListingVehicleSelection updateSeats(String value) => ListingVehicleSelection(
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
    horsepower: horsepower,
    batteryCapacity: batteryCapacity,
    doors: doors,
    seats: value,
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
    'batteryCapacity': batteryCapacity,
    'doors': doors,
    'seats': seats,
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
        batteryCapacity: json['batteryCapacity'] as String? ?? '',
        doors: json['doors'] as String? ?? '',
        seats: json['seats'] as String? ?? '',
      );
}

/// Renders a modification's engine size the way web's `ccToLiters`/
/// `String(mod.engineCapacityLiters)` does: no trailing ".0" for a whole
/// number (`2` not `2.0`), one decimal place otherwise (`2.5`) — matches
/// what the free-entry engine-size field expects a user to have typed by
/// hand, so an auto-filled value reads exactly like a manually-typed one.
String formatLiters(double liters) => liters == liters.roundToDouble()
    ? liters.toStringAsFixed(0)
    : liters.toStringAsFixed(1);
