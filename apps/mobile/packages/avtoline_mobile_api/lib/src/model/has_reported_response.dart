//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'has_reported_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class HasReportedResponse {
  /// Returns a new [HasReportedResponse] instance.
  HasReportedResponse({this.reported});

  @JsonKey(name: r'reported', required: false, includeIfNull: false)
  final bool? reported;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is HasReportedResponse && other.reported == reported;

  @override
  int get hashCode => reported.hashCode;

  factory HasReportedResponse.fromJson(Map<String, dynamic> json) =>
      _$HasReportedResponseFromJson(json);

  Map<String, dynamic> toJson() => _$HasReportedResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
