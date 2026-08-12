//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'otp_send_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OtpSendResponse {
  /// Returns a new [OtpSendResponse] instance.
  OtpSendResponse({this.message, this.code});

  @JsonKey(name: r'message', required: false, includeIfNull: false)
  final String? message;

  @JsonKey(name: r'code', required: false, includeIfNull: false)
  final String? code;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is OtpSendResponse &&
          other.message == message &&
          other.code == code;

  @override
  int get hashCode => message.hashCode + code.hashCode;

  factory OtpSendResponse.fromJson(Map<String, dynamic> json) =>
      _$OtpSendResponseFromJson(json);

  Map<String, dynamic> toJson() => _$OtpSendResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
