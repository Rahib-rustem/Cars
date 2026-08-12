//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'mobile_refresh_request.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MobileRefreshRequest {
  /// Returns a new [MobileRefreshRequest] instance.
  MobileRefreshRequest({required this.refreshToken});

  @JsonKey(name: r'refreshToken', required: true, includeIfNull: false)
  final String refreshToken;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MobileRefreshRequest && other.refreshToken == refreshToken;

  @override
  int get hashCode => refreshToken.hashCode;

  factory MobileRefreshRequest.fromJson(Map<String, dynamic> json) =>
      _$MobileRefreshRequestFromJson(json);

  Map<String, dynamic> toJson() => _$MobileRefreshRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
