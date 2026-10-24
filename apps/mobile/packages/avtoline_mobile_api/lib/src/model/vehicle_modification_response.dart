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
    this.categoryId,

    this.categoryName,

    this.doors,

    this.engineCapacityLiters,

    this.engineVolumeCc,

    this.fuelType,

    this.fuelTypeId,

    this.fuelTypeName,

    this.gearId,

    this.gearName,

    this.generationId,

    this.generationName,

    this.id,

    this.label,

    this.optionName,

    this.powerHp,

    this.seats,

    this.seatsOptions,

    this.transmission,

    this.transmissionId,

    this.transmissionName,
  });

  @JsonKey(name: r'categoryId', required: false, includeIfNull: false)
  final String? categoryId;

  @JsonKey(name: r'categoryName', required: false, includeIfNull: false)
  final String? categoryName;

  @JsonKey(name: r'doors', required: false, includeIfNull: false)
  final int? doors;

  @JsonKey(name: r'engineCapacityLiters', required: false, includeIfNull: false)
  final double? engineCapacityLiters;

  @JsonKey(name: r'engineVolumeCc', required: false, includeIfNull: false)
  final int? engineVolumeCc;

  @JsonKey(name: r'fuelType', required: false, includeIfNull: false)
  final String? fuelType;

  @JsonKey(name: r'fuelTypeId', required: false, includeIfNull: false)
  final String? fuelTypeId;

  @JsonKey(name: r'fuelTypeName', required: false, includeIfNull: false)
  final String? fuelTypeName;

  @JsonKey(name: r'gearId', required: false, includeIfNull: false)
  final String? gearId;

  @JsonKey(name: r'gearName', required: false, includeIfNull: false)
  final String? gearName;

  @JsonKey(name: r'generationId', required: false, includeIfNull: false)
  final String? generationId;

  @JsonKey(name: r'generationName', required: false, includeIfNull: false)
  final String? generationName;

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final String? id;

  @JsonKey(name: r'label', required: false, includeIfNull: false)
  final String? label;

  @JsonKey(name: r'optionName', required: false, includeIfNull: false)
  final String? optionName;

  @JsonKey(name: r'powerHp', required: false, includeIfNull: false)
  final int? powerHp;

  @JsonKey(name: r'seats', required: false, includeIfNull: false)
  final int? seats;

  @JsonKey(name: r'seatsOptions', required: false, includeIfNull: false)
  final List<int>? seatsOptions;

  @JsonKey(name: r'transmission', required: false, includeIfNull: false)
  final String? transmission;

  @JsonKey(name: r'transmissionId', required: false, includeIfNull: false)
  final String? transmissionId;

  @JsonKey(name: r'transmissionName', required: false, includeIfNull: false)
  final String? transmissionName;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VehicleModificationResponse &&
          other.categoryId == categoryId &&
          other.categoryName == categoryName &&
          other.doors == doors &&
          other.engineCapacityLiters == engineCapacityLiters &&
          other.engineVolumeCc == engineVolumeCc &&
          other.fuelType == fuelType &&
          other.fuelTypeId == fuelTypeId &&
          other.fuelTypeName == fuelTypeName &&
          other.gearId == gearId &&
          other.gearName == gearName &&
          other.generationId == generationId &&
          other.generationName == generationName &&
          other.id == id &&
          other.label == label &&
          other.optionName == optionName &&
          other.powerHp == powerHp &&
          other.seats == seats &&
          other.seatsOptions == seatsOptions &&
          other.transmission == transmission &&
          other.transmissionId == transmissionId &&
          other.transmissionName == transmissionName;

  @override
  int get hashCode =>
      categoryId.hashCode +
      categoryName.hashCode +
      doors.hashCode +
      engineCapacityLiters.hashCode +
      engineVolumeCc.hashCode +
      fuelType.hashCode +
      fuelTypeId.hashCode +
      fuelTypeName.hashCode +
      gearId.hashCode +
      gearName.hashCode +
      generationId.hashCode +
      generationName.hashCode +
      id.hashCode +
      label.hashCode +
      optionName.hashCode +
      powerHp.hashCode +
      seats.hashCode +
      seatsOptions.hashCode +
      transmission.hashCode +
      transmissionId.hashCode +
      transmissionName.hashCode;

  factory VehicleModificationResponse.fromJson(Map<String, dynamic> json) =>
      _$VehicleModificationResponseFromJson(json);

  Map<String, dynamic> toJson() => _$VehicleModificationResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
