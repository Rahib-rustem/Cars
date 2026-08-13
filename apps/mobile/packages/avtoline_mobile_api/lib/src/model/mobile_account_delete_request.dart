//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'mobile_account_delete_request.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MobileAccountDeleteRequest {
  /// Returns a new [MobileAccountDeleteRequest] instance.
  MobileAccountDeleteRequest({required this.code});

  @JsonKey(name: r'code', required: true, includeIfNull: false)
  final String code;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MobileAccountDeleteRequest && other.code == code;

  @override
  int get hashCode => code.hashCode;

  factory MobileAccountDeleteRequest.fromJson(Map<String, dynamic> json) =>
      _$MobileAccountDeleteRequestFromJson(json);

  Map<String, dynamic> toJson() => _$MobileAccountDeleteRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
