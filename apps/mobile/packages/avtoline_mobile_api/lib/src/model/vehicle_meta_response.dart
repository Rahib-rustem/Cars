//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:avtoline_mobile_api/src/model/vehicle_color_response.dart';
import 'package:avtoline_mobile_api/src/model/vehicle_option_response.dart';
import 'package:avtoline_mobile_api/src/model/vehicle_fuel_type_response.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'vehicle_meta_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VehicleMetaResponse {
  /// Returns a new [VehicleMetaResponse] instance.
  VehicleMetaResponse({
    this.categories,

    this.colors,

    this.engineVolumes,

    this.extras,

    this.fetchedAt,

    this.fuelTypes,

    this.gears,

    this.markets,

    this.seats,

    this.source_,

    this.transmissions,

    this.years,
  });

  @JsonKey(name: r'categories', required: false, includeIfNull: false)
  final List<VehicleOptionResponse>? categories;

  @JsonKey(name: r'colors', required: false, includeIfNull: false)
  final List<VehicleColorResponse>? colors;

  @JsonKey(name: r'engineVolumes', required: false, includeIfNull: false)
  final List<int>? engineVolumes;

  @JsonKey(name: r'extras', required: false, includeIfNull: false)
  final List<VehicleOptionResponse>? extras;

  @JsonKey(name: r'fetchedAt', required: false, includeIfNull: false)
  final String? fetchedAt;

  @JsonKey(name: r'fuelTypes', required: false, includeIfNull: false)
  final List<VehicleFuelTypeResponse>? fuelTypes;

  @JsonKey(name: r'gears', required: false, includeIfNull: false)
  final List<VehicleOptionResponse>? gears;

  @JsonKey(name: r'markets', required: false, includeIfNull: false)
  final List<VehicleOptionResponse>? markets;

  @JsonKey(name: r'seats', required: false, includeIfNull: false)
  final List<VehicleOptionResponse>? seats;

  @JsonKey(name: r'source', required: false, includeIfNull: false)
  final String? source_;

  @JsonKey(name: r'transmissions', required: false, includeIfNull: false)
  final List<VehicleOptionResponse>? transmissions;

  @JsonKey(name: r'years', required: false, includeIfNull: false)
  final List<int>? years;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VehicleMetaResponse &&
          other.categories == categories &&
          other.colors == colors &&
          other.engineVolumes == engineVolumes &&
          other.extras == extras &&
          other.fetchedAt == fetchedAt &&
          other.fuelTypes == fuelTypes &&
          other.gears == gears &&
          other.markets == markets &&
          other.seats == seats &&
          other.source_ == source_ &&
          other.transmissions == transmissions &&
          other.years == years;

  @override
  int get hashCode =>
      categories.hashCode +
      colors.hashCode +
      engineVolumes.hashCode +
      extras.hashCode +
      fetchedAt.hashCode +
      fuelTypes.hashCode +
      gears.hashCode +
      markets.hashCode +
      seats.hashCode +
      source_.hashCode +
      transmissions.hashCode +
      years.hashCode;

  factory VehicleMetaResponse.fromJson(Map<String, dynamic> json) =>
      _$VehicleMetaResponseFromJson(json);

  Map<String, dynamic> toJson() => _$VehicleMetaResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
