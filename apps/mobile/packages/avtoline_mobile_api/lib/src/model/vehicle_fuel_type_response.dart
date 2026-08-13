//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'vehicle_fuel_type_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VehicleFuelTypeResponse {
  /// Returns a new [VehicleFuelTypeResponse] instance.
  VehicleFuelTypeResponse({this.id, this.name, this.dependentFields});

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final String? id;

  @JsonKey(name: r'name', required: false, includeIfNull: false)
  final String? name;

  @JsonKey(name: r'dependentFields', required: false, includeIfNull: false)
  final List<String>? dependentFields;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VehicleFuelTypeResponse &&
          other.id == id &&
          other.name == name &&
          other.dependentFields == dependentFields;

  @override
  int get hashCode => id.hashCode + name.hashCode + dependentFields.hashCode;

  factory VehicleFuelTypeResponse.fromJson(Map<String, dynamic> json) =>
      _$VehicleFuelTypeResponseFromJson(json);

  Map<String, dynamic> toJson() => _$VehicleFuelTypeResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
