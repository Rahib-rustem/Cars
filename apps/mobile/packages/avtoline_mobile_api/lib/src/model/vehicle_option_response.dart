//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'vehicle_option_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VehicleOptionResponse {
  /// Returns a new [VehicleOptionResponse] instance.
  VehicleOptionResponse({this.iconUrl, this.id, this.name});

  @JsonKey(name: r'iconUrl', required: false, includeIfNull: false)
  final String? iconUrl;

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final String? id;

  @JsonKey(name: r'name', required: false, includeIfNull: false)
  final String? name;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VehicleOptionResponse &&
          other.iconUrl == iconUrl &&
          other.id == id &&
          other.name == name;

  @override
  int get hashCode => iconUrl.hashCode + id.hashCode + name.hashCode;

  factory VehicleOptionResponse.fromJson(Map<String, dynamic> json) =>
      _$VehicleOptionResponseFromJson(json);

  Map<String, dynamic> toJson() => _$VehicleOptionResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
