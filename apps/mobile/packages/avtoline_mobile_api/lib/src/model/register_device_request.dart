//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'register_device_request.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class RegisterDeviceRequest {
  /// Returns a new [RegisterDeviceRequest] instance.
  RegisterDeviceRequest({
    required this.appVersion,

    required this.deviceId,

    required this.locale,

    required this.platform,

    required this.pushToken,
  });

  @JsonKey(name: r'appVersion', required: true, includeIfNull: false)
  final String appVersion;

  @JsonKey(name: r'deviceId', required: true, includeIfNull: false)
  final String deviceId;

  @JsonKey(name: r'locale', required: true, includeIfNull: false)
  final String locale;

  @JsonKey(name: r'platform', required: true, includeIfNull: false)
  final String platform;

  @JsonKey(name: r'pushToken', required: true, includeIfNull: false)
  final String pushToken;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is RegisterDeviceRequest &&
          other.appVersion == appVersion &&
          other.deviceId == deviceId &&
          other.locale == locale &&
          other.platform == platform &&
          other.pushToken == pushToken;

  @override
  int get hashCode =>
      appVersion.hashCode +
      deviceId.hashCode +
      locale.hashCode +
      platform.hashCode +
      pushToken.hashCode;

  factory RegisterDeviceRequest.fromJson(Map<String, dynamic> json) =>
      _$RegisterDeviceRequestFromJson(json);

  Map<String, dynamic> toJson() => _$RegisterDeviceRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
