// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'device_registration_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$DeviceRegistrationResponseCWProxy {
  DeviceRegistrationResponse deviceId(String? deviceId);

  DeviceRegistrationResponse platform(String? platform);

  DeviceRegistrationResponse locale(String? locale);

  DeviceRegistrationResponse appVersion(String? appVersion);

  DeviceRegistrationResponse registeredAt(DateTime? registeredAt);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `DeviceRegistrationResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// DeviceRegistrationResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  DeviceRegistrationResponse call({
    String? deviceId,
    String? platform,
    String? locale,
    String? appVersion,
    DateTime? registeredAt,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfDeviceRegistrationResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfDeviceRegistrationResponse.copyWith.fieldName(...)`
class _$DeviceRegistrationResponseCWProxyImpl
    implements _$DeviceRegistrationResponseCWProxy {
  const _$DeviceRegistrationResponseCWProxyImpl(this._value);

  final DeviceRegistrationResponse _value;

  @override
  DeviceRegistrationResponse deviceId(String? deviceId) =>
      this(deviceId: deviceId);

  @override
  DeviceRegistrationResponse platform(String? platform) =>
      this(platform: platform);

  @override
  DeviceRegistrationResponse locale(String? locale) => this(locale: locale);

  @override
  DeviceRegistrationResponse appVersion(String? appVersion) =>
      this(appVersion: appVersion);

  @override
  DeviceRegistrationResponse registeredAt(DateTime? registeredAt) =>
      this(registeredAt: registeredAt);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `DeviceRegistrationResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// DeviceRegistrationResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  DeviceRegistrationResponse call({
    Object? deviceId = const $CopyWithPlaceholder(),
    Object? platform = const $CopyWithPlaceholder(),
    Object? locale = const $CopyWithPlaceholder(),
    Object? appVersion = const $CopyWithPlaceholder(),
    Object? registeredAt = const $CopyWithPlaceholder(),
  }) {
    return DeviceRegistrationResponse(
      deviceId: deviceId == const $CopyWithPlaceholder()
          ? _value.deviceId
          // ignore: cast_nullable_to_non_nullable
          : deviceId as String?,
      platform: platform == const $CopyWithPlaceholder()
          ? _value.platform
          // ignore: cast_nullable_to_non_nullable
          : platform as String?,
      locale: locale == const $CopyWithPlaceholder()
          ? _value.locale
          // ignore: cast_nullable_to_non_nullable
          : locale as String?,
      appVersion: appVersion == const $CopyWithPlaceholder()
          ? _value.appVersion
          // ignore: cast_nullable_to_non_nullable
          : appVersion as String?,
      registeredAt: registeredAt == const $CopyWithPlaceholder()
          ? _value.registeredAt
          // ignore: cast_nullable_to_non_nullable
          : registeredAt as DateTime?,
    );
  }
}

extension $DeviceRegistrationResponseCopyWith on DeviceRegistrationResponse {
  /// Returns a callable class that can be used as follows: `instanceOfDeviceRegistrationResponse.copyWith(...)` or like so:`instanceOfDeviceRegistrationResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$DeviceRegistrationResponseCWProxy get copyWith =>
      _$DeviceRegistrationResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DeviceRegistrationResponse _$DeviceRegistrationResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('DeviceRegistrationResponse', json, ($checkedConvert) {
  final val = DeviceRegistrationResponse(
    deviceId: $checkedConvert('deviceId', (v) => v as String?),
    platform: $checkedConvert('platform', (v) => v as String?),
    locale: $checkedConvert('locale', (v) => v as String?),
    appVersion: $checkedConvert('appVersion', (v) => v as String?),
    registeredAt: $checkedConvert(
      'registeredAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
  );
  return val;
});

Map<String, dynamic> _$DeviceRegistrationResponseToJson(
  DeviceRegistrationResponse instance,
) => <String, dynamic>{
  'deviceId': ?instance.deviceId,
  'platform': ?instance.platform,
  'locale': ?instance.locale,
  'appVersion': ?instance.appVersion,
  'registeredAt': ?instance.registeredAt?.toIso8601String(),
};
