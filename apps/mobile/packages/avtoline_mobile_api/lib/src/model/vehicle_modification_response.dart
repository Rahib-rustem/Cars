//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'vehicle_modification_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VehicleModificationResponse {
  /// Returns a new [VehicleModificationResponse] instance.
  VehicleModificationResponse({
    this.id,

    this.label,

    this.optionName,

    this.generationId,

    this.generationName,

    this.categoryId,

    this.categoryName,

    this.fuelTypeId,

    this.fuelTypeName,

    this.fuelType,

    this.gearId,

    this.gearName,

    this.transmissionId,

    this.transmissionName,

    this.transmission,

    this.engineCapacityLiters,

    this.engineVolumeCc,

    this.powerHp,

    this.seats,

    this.doors,
  });

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final String? id;

  @JsonKey(name: r'label', required: false, includeIfNull: false)
  final String? label;

  @JsonKey(name: r'optionName', required: false, includeIfNull: false)
  final String? optionName;

  @JsonKey(name: r'generationId', required: false, includeIfNull: false)
  final String? generationId;

  @JsonKey(name: r'generationName', required: false, includeIfNull: false)
  final String? generationName;

  @JsonKey(name: r'categoryId', required: false, includeIfNull: false)
  final String? categoryId;

  @JsonKey(name: r'categoryName', required: false, includeIfNull: false)
  final String? categoryName;

  @JsonKey(name: r'fuelTypeId', required: false, includeIfNull: false)
  final String? fuelTypeId;

  @JsonKey(name: r'fuelTypeName', required: false, includeIfNull: false)
  final String? fuelTypeName;

  @JsonKey(name: r'fuelType', required: false, includeIfNull: false)
  final String? fuelType;

  @JsonKey(name: r'gearId', required: false, includeIfNull: false)
  final String? gearId;

  @JsonKey(name: r'gearName', required: false, includeIfNull: false)
  final String? gearName;

  @JsonKey(name: r'transmissionId', required: false, includeIfNull: false)
  final String? transmissionId;

  @JsonKey(name: r'transmissionName', required: false, includeIfNull: false)
  final String? transmissionName;

  @JsonKey(name: r'transmission', required: false, includeIfNull: false)
  final String? transmission;

  @JsonKey(name: r'engineCapacityLiters', required: false, includeIfNull: false)
  final double? engineCapacityLiters;

  @JsonKey(name: r'engineVolumeCc', required: false, includeIfNull: false)
  final int? engineVolumeCc;

  @JsonKey(name: r'powerHp', required: false, includeIfNull: false)
  final int? powerHp;

  @JsonKey(name: r'seats', required: false, includeIfNull: false)
  final int? seats;

  @JsonKey(name: r'doors', required: false, includeIfNull: false)
  final int? doors;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VehicleModificationResponse &&
          other.id == id &&
          other.label == label &&
          other.optionName == optionName &&
          other.generationId == generationId &&
          other.generationName == generationName &&
          other.categoryId == categoryId &&
          other.categoryName == categoryName &&
          other.fuelTypeId == fuelTypeId &&
          other.fuelTypeName == fuelTypeName &&
          other.fuelType == fuelType &&
          other.gearId == gearId &&
          other.gearName == gearName &&
          other.transmissionId == transmissionId &&
          other.transmissionName == transmissionName &&
          other.transmission == transmission &&
          other.engineCapacityLiters == engineCapacityLiters &&
          other.engineVolumeCc == engineVolumeCc &&
          other.powerHp == powerHp &&
          other.seats == seats &&
          other.doors == doors;

  @override
  int get hashCode =>
      id.hashCode +
      label.hashCode +
      optionName.hashCode +
      generationId.hashCode +
      generationName.hashCode +
      categoryId.hashCode +
      categoryName.hashCode +
      fuelTypeId.hashCode +
      fuelTypeName.hashCode +
      fuelType.hashCode +
      gearId.hashCode +
      gearName.hashCode +
      transmissionId.hashCode +
      transmissionName.hashCode +
      transmission.hashCode +
      engineCapacityLiters.hashCode +
      engineVolumeCc.hashCode +
      powerHp.hashCode +
      seats.hashCode +
      doors.hashCode;

  factory VehicleModificationResponse.fromJson(Map<String, dynamic> json) =>
      _$VehicleModificationResponseFromJson(json);

  Map<String, dynamic> toJson() => _$VehicleModificationResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
