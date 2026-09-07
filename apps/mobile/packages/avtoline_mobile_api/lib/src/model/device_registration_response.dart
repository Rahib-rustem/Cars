//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'device_registration_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DeviceRegistrationResponse {
  /// Returns a new [DeviceRegistrationResponse] instance.
  DeviceRegistrationResponse({
    this.appVersion,

    this.deviceId,

    this.locale,

    this.platform,

    this.registeredAt,
  });

  @JsonKey(name: r'appVersion', required: false, includeIfNull: false)
  final String? appVersion;

  @JsonKey(name: r'deviceId', required: false, includeIfNull: false)
  final String? deviceId;

  @JsonKey(name: r'locale', required: false, includeIfNull: false)
  final String? locale;

  @JsonKey(name: r'platform', required: false, includeIfNull: false)
  final String? platform;

  @JsonKey(name: r'registeredAt', required: false, includeIfNull: false)
  final DateTime? registeredAt;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DeviceRegistrationResponse &&
          other.appVersion == appVersion &&
          other.deviceId == deviceId &&
          other.locale == locale &&
          other.platform == platform &&
          other.registeredAt == registeredAt;

  @override
  int get hashCode =>
      appVersion.hashCode +
      deviceId.hashCode +
      locale.hashCode +
      platform.hashCode +
      registeredAt.hashCode;

  factory DeviceRegistrationResponse.fromJson(Map<String, dynamic> json) =>
      _$DeviceRegistrationResponseFromJson(json);

  Map<String, dynamic> toJson() => _$DeviceRegistrationResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
