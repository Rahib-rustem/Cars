//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:avtoline_mobile_api/src/model/vehicle_make_response.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'vehicle_makes_grouped_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VehicleMakesGroupedResponse {
  /// Returns a new [VehicleMakesGroupedResponse] instance.
  VehicleMakesGroupedResponse({this.other, this.popular, this.totalCount});

  @JsonKey(name: r'other', required: false, includeIfNull: false)
  final List<VehicleMakeResponse>? other;

  @JsonKey(name: r'popular', required: false, includeIfNull: false)
  final List<VehicleMakeResponse>? popular;

  @JsonKey(name: r'totalCount', required: false, includeIfNull: false)
  final int? totalCount;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VehicleMakesGroupedResponse &&
          other.other == other &&
          other.popular == popular &&
          other.totalCount == totalCount;

  @override
  int get hashCode => other.hashCode + popular.hashCode + totalCount.hashCode;

  factory VehicleMakesGroupedResponse.fromJson(Map<String, dynamic> json) =>
      _$VehicleMakesGroupedResponseFromJson(json);

  Map<String, dynamic> toJson() => _$VehicleMakesGroupedResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
