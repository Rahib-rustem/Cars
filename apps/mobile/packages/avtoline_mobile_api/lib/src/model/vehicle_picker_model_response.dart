//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'vehicle_picker_model_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VehiclePickerModelResponse {
  /// Returns a new [VehiclePickerModelResponse] instance.
  VehiclePickerModelResponse({this.id, this.name, this.series, this.suggested});

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final String? id;

  @JsonKey(name: r'name', required: false, includeIfNull: false)
  final String? name;

  @JsonKey(name: r'series', required: false, includeIfNull: false)
  final bool? series;

  @JsonKey(name: r'suggested', required: false, includeIfNull: false)
  final bool? suggested;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VehiclePickerModelResponse &&
          other.id == id &&
          other.name == name &&
          other.series == series &&
          other.suggested == suggested;

  @override
  int get hashCode =>
      id.hashCode + name.hashCode + series.hashCode + suggested.hashCode;

  factory VehiclePickerModelResponse.fromJson(Map<String, dynamic> json) =>
      _$VehiclePickerModelResponseFromJson(json);

  Map<String, dynamic> toJson() => _$VehiclePickerModelResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
