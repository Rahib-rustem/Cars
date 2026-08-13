//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'vehicle_variant_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VehicleVariantResponse {
  /// Returns a new [VehicleVariantResponse] instance.
  VehicleVariantResponse({
    this.sourceFuelTypeId,

    this.sourceFuelTypeName,

    this.fuelType,

    this.engineVolume,

    this.power,

    this.batteryCapacity,

    this.sourceTransmissionId,

    this.sourceTransmissionName,

    this.transmission,
  });

  @JsonKey(name: r'sourceFuelTypeId', required: false, includeIfNull: false)
  final String? sourceFuelTypeId;

  @JsonKey(name: r'sourceFuelTypeName', required: false, includeIfNull: false)
  final String? sourceFuelTypeName;

  @JsonKey(name: r'fuelType', required: false, includeIfNull: false)
  final String? fuelType;

  @JsonKey(name: r'engineVolume', required: false, includeIfNull: false)
  final int? engineVolume;

  @JsonKey(name: r'power', required: false, includeIfNull: false)
  final int? power;

  @JsonKey(name: r'batteryCapacity', required: false, includeIfNull: false)
  final double? batteryCapacity;

  @JsonKey(name: r'sourceTransmissionId', required: false, includeIfNull: false)
  final String? sourceTransmissionId;

  @JsonKey(
    name: r'sourceTransmissionName',
    required: false,
    includeIfNull: false,
  )
  final String? sourceTransmissionName;

  @JsonKey(name: r'transmission', required: false, includeIfNull: false)
  final String? transmission;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VehicleVariantResponse &&
          other.sourceFuelTypeId == sourceFuelTypeId &&
          other.sourceFuelTypeName == sourceFuelTypeName &&
          other.fuelType == fuelType &&
          other.engineVolume == engineVolume &&
          other.power == power &&
          other.batteryCapacity == batteryCapacity &&
          other.sourceTransmissionId == sourceTransmissionId &&
          other.sourceTransmissionName == sourceTransmissionName &&
          other.transmission == transmission;

  @override
  int get hashCode =>
      sourceFuelTypeId.hashCode +
      sourceFuelTypeName.hashCode +
      fuelType.hashCode +
      engineVolume.hashCode +
      power.hashCode +
      batteryCapacity.hashCode +
      sourceTransmissionId.hashCode +
      sourceTransmissionName.hashCode +
      transmission.hashCode;

  factory VehicleVariantResponse.fromJson(Map<String, dynamic> json) =>
      _$VehicleVariantResponseFromJson(json);

  Map<String, dynamic> toJson() => _$VehicleVariantResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
