//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'vehicle_generation_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VehicleGenerationResponse {
  /// Returns a new [VehicleGenerationResponse] instance.
  VehicleGenerationResponse({
    this.id,

    this.name,

    this.photoUrl,

    this.thumbnailUrl,

    this.yearFrom,

    this.yearTo,

    this.yearsLabel,
  });

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final String? id;

  @JsonKey(name: r'name', required: false, includeIfNull: false)
  final String? name;

  @JsonKey(name: r'photoUrl', required: false, includeIfNull: false)
  final String? photoUrl;

  @JsonKey(name: r'thumbnailUrl', required: false, includeIfNull: false)
  final String? thumbnailUrl;

  @JsonKey(name: r'yearFrom', required: false, includeIfNull: false)
  final int? yearFrom;

  @JsonKey(name: r'yearTo', required: false, includeIfNull: false)
  final int? yearTo;

  @JsonKey(name: r'yearsLabel', required: false, includeIfNull: false)
  final String? yearsLabel;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VehicleGenerationResponse &&
          other.id == id &&
          other.name == name &&
          other.photoUrl == photoUrl &&
          other.thumbnailUrl == thumbnailUrl &&
          other.yearFrom == yearFrom &&
          other.yearTo == yearTo &&
          other.yearsLabel == yearsLabel;

  @override
  int get hashCode =>
      id.hashCode +
      name.hashCode +
      photoUrl.hashCode +
      thumbnailUrl.hashCode +
      yearFrom.hashCode +
      yearTo.hashCode +
      yearsLabel.hashCode;

  factory VehicleGenerationResponse.fromJson(Map<String, dynamic> json) =>
      _$VehicleGenerationResponseFromJson(json);

  Map<String, dynamic> toJson() => _$VehicleGenerationResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
