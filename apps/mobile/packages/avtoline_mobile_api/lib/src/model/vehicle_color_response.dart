//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'vehicle_color_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VehicleColorResponse {
  /// Returns a new [VehicleColorResponse] instance.
  VehicleColorResponse({this.id, this.name, this.hex});

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final String? id;

  @JsonKey(name: r'name', required: false, includeIfNull: false)
  final String? name;

  @JsonKey(name: r'hex', required: false, includeIfNull: false)
  final String? hex;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VehicleColorResponse &&
          other.id == id &&
          other.name == name &&
          other.hex == hex;

  @override
  int get hashCode => id.hashCode + name.hashCode + hex.hashCode;

  factory VehicleColorResponse.fromJson(Map<String, dynamic> json) =>
      _$VehicleColorResponseFromJson(json);

  Map<String, dynamic> toJson() => _$VehicleColorResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
