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
    this.batteryCapacity,

    this.engineVolume,

    this.fuelType,

    this.power,

    this.sourceFuelTypeId,

    this.sourceFuelTypeName,

    this.sourceTransmissionId,

    this.sourceTransmissionName,

    this.transmission,
  });

  @JsonKey(name: r'batteryCapacity', required: false, includeIfNull: false)
  final double? batteryCapacity;

  @JsonKey(name: r'engineVolume', required: false, includeIfNull: false)
  final int? engineVolume;

  @JsonKey(name: r'fuelType', required: false, includeIfNull: false)
  final String? fuelType;

  @JsonKey(name: r'power', required: false, includeIfNull: false)
  final int? power;

  @JsonKey(name: r'sourceFuelTypeId', required: false, includeIfNull: false)
  final String? sourceFuelTypeId;

  @JsonKey(name: r'sourceFuelTypeName', required: false, includeIfNull: false)
  final String? sourceFuelTypeName;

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
          other.batteryCapacity == batteryCapacity &&
          other.engineVolume == engineVolume &&
          other.fuelType == fuelType &&
          other.power == power &&
          other.sourceFuelTypeId == sourceFuelTypeId &&
          other.sourceFuelTypeName == sourceFuelTypeName &&
          other.sourceTransmissionId == sourceTransmissionId &&
          other.sourceTransmissionName == sourceTransmissionName &&
          other.transmission == transmission;

  @override
  int get hashCode =>
      batteryCapacity.hashCode +
      engineVolume.hashCode +
      fuelType.hashCode +
      power.hashCode +
      sourceFuelTypeId.hashCode +
      sourceFuelTypeName.hashCode +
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
