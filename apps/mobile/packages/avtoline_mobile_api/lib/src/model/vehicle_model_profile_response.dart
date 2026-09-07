//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:avtoline_mobile_api/src/model/vehicle_variant_response.dart';
import 'package:avtoline_mobile_api/src/model/vehicle_generation_response.dart';
import 'package:avtoline_mobile_api/src/model/vehicle_modification_response.dart';
import 'package:avtoline_mobile_api/src/model/vehicle_option_response.dart';
import 'package:avtoline_mobile_api/src/model/vehicle_fuel_type_response.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'vehicle_model_profile_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VehicleModelProfileResponse {
  /// Returns a new [VehicleModelProfileResponse] instance.
  VehicleModelProfileResponse({
    this.categories,

    this.doors,

    this.fuelTypes,

    this.gears,

    this.generations,

    this.makeId,

    this.modelId,

    this.modifications,

    this.seats,

    this.transmissions,

    this.variants,

    this.years,
  });

  @JsonKey(name: r'categories', required: false, includeIfNull: false)
  final List<VehicleOptionResponse>? categories;

  @JsonKey(name: r'doors', required: false, includeIfNull: false)
  final List<int>? doors;

  @JsonKey(name: r'fuelTypes', required: false, includeIfNull: false)
  final List<VehicleFuelTypeResponse>? fuelTypes;

  @JsonKey(name: r'gears', required: false, includeIfNull: false)
  final List<VehicleOptionResponse>? gears;

  @JsonKey(name: r'generations', required: false, includeIfNull: false)
  final List<VehicleGenerationResponse>? generations;

  @JsonKey(name: r'makeId', required: false, includeIfNull: false)
  final String? makeId;

  @JsonKey(name: r'modelId', required: false, includeIfNull: false)
  final String? modelId;

  @JsonKey(name: r'modifications', required: false, includeIfNull: false)
  final List<VehicleModificationResponse>? modifications;

  @JsonKey(name: r'seats', required: false, includeIfNull: false)
  final List<int>? seats;

  @JsonKey(name: r'transmissions', required: false, includeIfNull: false)
  final List<VehicleOptionResponse>? transmissions;

  @JsonKey(name: r'variants', required: false, includeIfNull: false)
  final List<VehicleVariantResponse>? variants;

  @JsonKey(name: r'years', required: false, includeIfNull: false)
  final List<int>? years;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VehicleModelProfileResponse &&
          other.categories == categories &&
          other.doors == doors &&
          other.fuelTypes == fuelTypes &&
          other.gears == gears &&
          other.generations == generations &&
          other.makeId == makeId &&
          other.modelId == modelId &&
          other.modifications == modifications &&
          other.seats == seats &&
          other.transmissions == transmissions &&
          other.variants == variants &&
          other.years == years;

  @override
  int get hashCode =>
      categories.hashCode +
      doors.hashCode +
      fuelTypes.hashCode +
      gears.hashCode +
      generations.hashCode +
      makeId.hashCode +
      modelId.hashCode +
      modifications.hashCode +
      seats.hashCode +
      transmissions.hashCode +
      variants.hashCode +
      years.hashCode;

  factory VehicleModelProfileResponse.fromJson(Map<String, dynamic> json) =>
      _$VehicleModelProfileResponseFromJson(json);

  Map<String, dynamic> toJson() => _$VehicleModelProfileResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
