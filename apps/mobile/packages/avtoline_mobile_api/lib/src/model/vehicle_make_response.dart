//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'vehicle_make_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VehicleMakeResponse {
  /// Returns a new [VehicleMakeResponse] instance.
  VehicleMakeResponse({
    this.id,

    this.logoUrl,

    this.modelCount,

    this.name,

    this.popular,
  });

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final String? id;

  @JsonKey(name: r'logoUrl', required: false, includeIfNull: false)
  final String? logoUrl;

  @JsonKey(name: r'modelCount', required: false, includeIfNull: false)
  final int? modelCount;

  @JsonKey(name: r'name', required: false, includeIfNull: false)
  final String? name;

  @JsonKey(name: r'popular', required: false, includeIfNull: false)
  final bool? popular;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VehicleMakeResponse &&
          other.id == id &&
          other.logoUrl == logoUrl &&
          other.modelCount == modelCount &&
          other.name == name &&
          other.popular == popular;

  @override
  int get hashCode =>
      id.hashCode +
      logoUrl.hashCode +
      modelCount.hashCode +
      name.hashCode +
      popular.hashCode;

  factory VehicleMakeResponse.fromJson(Map<String, dynamic> json) =>
      _$VehicleMakeResponseFromJson(json);

  Map<String, dynamic> toJson() => _$VehicleMakeResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
