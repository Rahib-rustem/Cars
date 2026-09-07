//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'mobile_otp_verify_request.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MobileOtpVerifyRequest {
  /// Returns a new [MobileOtpVerifyRequest] instance.
  MobileOtpVerifyRequest({
    required this.appVersion,

    required this.code,

    required this.deviceId,

    required this.phone,

    required this.platform,
  });

  @JsonKey(name: r'appVersion', required: true, includeIfNull: false)
  final String appVersion;

  @JsonKey(name: r'code', required: true, includeIfNull: false)
  final String code;

  @JsonKey(name: r'deviceId', required: true, includeIfNull: false)
  final String deviceId;

  @JsonKey(name: r'phone', required: true, includeIfNull: false)
  final String phone;

  @JsonKey(name: r'platform', required: true, includeIfNull: false)
  final String platform;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MobileOtpVerifyRequest &&
          other.appVersion == appVersion &&
          other.code == code &&
          other.deviceId == deviceId &&
          other.phone == phone &&
          other.platform == platform;

  @override
  int get hashCode =>
      appVersion.hashCode +
      code.hashCode +
      deviceId.hashCode +
      phone.hashCode +
      platform.hashCode;

  factory MobileOtpVerifyRequest.fromJson(Map<String, dynamic> json) =>
      _$MobileOtpVerifyRequestFromJson(json);

  Map<String, dynamic> toJson() => _$MobileOtpVerifyRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
