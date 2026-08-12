// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'register_device_request.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$RegisterDeviceRequestCWProxy {
  RegisterDeviceRequest deviceId(String deviceId);

  RegisterDeviceRequest platform(String platform);

  RegisterDeviceRequest pushToken(String pushToken);

  RegisterDeviceRequest locale(String locale);

  RegisterDeviceRequest appVersion(String appVersion);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `RegisterDeviceRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// RegisterDeviceRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  RegisterDeviceRequest call({
    String deviceId,
    String platform,
    String pushToken,
    String locale,
    String appVersion,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfRegisterDeviceRequest.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfRegisterDeviceRequest.copyWith.fieldName(...)`
class _$RegisterDeviceRequestCWProxyImpl
    implements _$RegisterDeviceRequestCWProxy {
  const _$RegisterDeviceRequestCWProxyImpl(this._value);

  final RegisterDeviceRequest _value;

  @override
  RegisterDeviceRequest deviceId(String deviceId) => this(deviceId: deviceId);

  @override
  RegisterDeviceRequest platform(String platform) => this(platform: platform);

  @override
  RegisterDeviceRequest pushToken(String pushToken) =>
      this(pushToken: pushToken);

  @override
  RegisterDeviceRequest locale(String locale) => this(locale: locale);

  @override
  RegisterDeviceRequest appVersion(String appVersion) =>
      this(appVersion: appVersion);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `RegisterDeviceRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// RegisterDeviceRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  RegisterDeviceRequest call({
    Object? deviceId = const $CopyWithPlaceholder(),
    Object? platform = const $CopyWithPlaceholder(),
    Object? pushToken = const $CopyWithPlaceholder(),
    Object? locale = const $CopyWithPlaceholder(),
    Object? appVersion = const $CopyWithPlaceholder(),
  }) {
    return RegisterDeviceRequest(
      deviceId: deviceId == const $CopyWithPlaceholder()
          ? _value.deviceId
          // ignore: cast_nullable_to_non_nullable
          : deviceId as String,
      platform: platform == const $CopyWithPlaceholder()
          ? _value.platform
          // ignore: cast_nullable_to_non_nullable
          : platform as String,
      pushToken: pushToken == const $CopyWithPlaceholder()
          ? _value.pushToken
          // ignore: cast_nullable_to_non_nullable
          : pushToken as String,
      locale: locale == const $CopyWithPlaceholder()
          ? _value.locale
          // ignore: cast_nullable_to_non_nullable
          : locale as String,
      appVersion: appVersion == const $CopyWithPlaceholder()
          ? _value.appVersion
          // ignore: cast_nullable_to_non_nullable
          : appVersion as String,
    );
  }
}

extension $RegisterDeviceRequestCopyWith on RegisterDeviceRequest {
  /// Returns a callable class that can be used as follows: `instanceOfRegisterDeviceRequest.copyWith(...)` or like so:`instanceOfRegisterDeviceRequest.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$RegisterDeviceRequestCWProxy get copyWith =>
      _$RegisterDeviceRequestCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

RegisterDeviceRequest _$RegisterDeviceRequestFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('RegisterDeviceRequest', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'deviceId',
      'platform',
      'pushToken',
      'locale',
      'appVersion',
    ],
  );
  final val = RegisterDeviceRequest(
    deviceId: $checkedConvert('deviceId', (v) => v as String),
    platform: $checkedConvert('platform', (v) => v as String),
    pushToken: $checkedConvert('pushToken', (v) => v as String),
    locale: $checkedConvert('locale', (v) => v as String),
    appVersion: $checkedConvert('appVersion', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$RegisterDeviceRequestToJson(
  RegisterDeviceRequest instance,
) => <String, dynamic>{
  'deviceId': instance.deviceId,
  'platform': instance.platform,
  'pushToken': instance.pushToken,
  'locale': instance.locale,
  'appVersion': instance.appVersion,
};
