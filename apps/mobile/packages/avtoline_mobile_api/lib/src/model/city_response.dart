//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'city_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CityResponse {
  /// Returns a new [CityResponse] instance.
  CityResponse({this.id, this.name, this.slug});

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final int? id;

  @JsonKey(name: r'name', required: false, includeIfNull: false)
  final String? name;

  @JsonKey(name: r'slug', required: false, includeIfNull: false)
  final String? slug;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CityResponse &&
          other.id == id &&
          other.name == name &&
          other.slug == slug;

  @override
  int get hashCode => id.hashCode + name.hashCode + slug.hashCode;

  factory CityResponse.fromJson(Map<String, dynamic> json) =>
      _$CityResponseFromJson(json);

  Map<String, dynamic> toJson() => _$CityResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
