//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'vehicle_model_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VehicleModelResponse {
  /// Returns a new [VehicleModelResponse] instance.
  VehicleModelResponse({this.id, this.name});

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final String? id;

  @JsonKey(name: r'name', required: false, includeIfNull: false)
  final String? name;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VehicleModelResponse && other.id == id && other.name == name;

  @override
  int get hashCode => id.hashCode + name.hashCode;

  factory VehicleModelResponse.fromJson(Map<String, dynamic> json) =>
      _$VehicleModelResponseFromJson(json);

  Map<String, dynamic> toJson() => _$VehicleModelResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
