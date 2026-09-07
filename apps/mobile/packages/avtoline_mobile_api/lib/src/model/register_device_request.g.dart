// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'register_device_request.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$RegisterDeviceRequestCWProxy {
  RegisterDeviceRequest appVersion(String appVersion);

  RegisterDeviceRequest deviceId(String deviceId);

  RegisterDeviceRequest locale(String locale);

  RegisterDeviceRequest platform(String platform);

  RegisterDeviceRequest pushToken(String pushToken);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `RegisterDeviceRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// RegisterDeviceRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  RegisterDeviceRequest call({
    String appVersion,
    String deviceId,
    String locale,
    String platform,
    String pushToken,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfRegisterDeviceRequest.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfRegisterDeviceRequest.copyWith.fieldName(...)`
class _$RegisterDeviceRequestCWProxyImpl
    implements _$RegisterDeviceRequestCWProxy {
  const _$RegisterDeviceRequestCWProxyImpl(this._value);

  final RegisterDeviceRequest _value;

  @override
  RegisterDeviceRequest appVersion(String appVersion) =>
      this(appVersion: appVersion);

  @override
  RegisterDeviceRequest deviceId(String deviceId) => this(deviceId: deviceId);

  @override
  RegisterDeviceRequest locale(String locale) => this(locale: locale);

  @override
  RegisterDeviceRequest platform(String platform) => this(platform: platform);

  @override
  RegisterDeviceRequest pushToken(String pushToken) =>
      this(pushToken: pushToken);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `RegisterDeviceRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// RegisterDeviceRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  RegisterDeviceRequest call({
    Object? appVersion = const $CopyWithPlaceholder(),
    Object? deviceId = const $CopyWithPlaceholder(),
    Object? locale = const $CopyWithPlaceholder(),
    Object? platform = const $CopyWithPlaceholder(),
    Object? pushToken = const $CopyWithPlaceholder(),
  }) {
    return RegisterDeviceRequest(
      appVersion: appVersion == const $CopyWithPlaceholder()
          ? _value.appVersion
          // ignore: cast_nullable_to_non_nullable
          : appVersion as String,
      deviceId: deviceId == const $CopyWithPlaceholder()
          ? _value.deviceId
          // ignore: cast_nullable_to_non_nullable
          : deviceId as String,
      locale: locale == const $CopyWithPlaceholder()
          ? _value.locale
          // ignore: cast_nullable_to_non_nullable
          : locale as String,
      platform: platform == const $CopyWithPlaceholder()
          ? _value.platform
          // ignore: cast_nullable_to_non_nullable
          : platform as String,
      pushToken: pushToken == const $CopyWithPlaceholder()
          ? _value.pushToken
          // ignore: cast_nullable_to_non_nullable
          : pushToken as String,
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
      'appVersion',
      'deviceId',
      'locale',
      'platform',
      'pushToken',
    ],
  );
  final val = RegisterDeviceRequest(
    appVersion: $checkedConvert('appVersion', (v) => v as String),
    deviceId: $checkedConvert('deviceId', (v) => v as String),
    locale: $checkedConvert('locale', (v) => v as String),
    platform: $checkedConvert('platform', (v) => v as String),
    pushToken: $checkedConvert('pushToken', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$RegisterDeviceRequestToJson(
  RegisterDeviceRequest instance,
) => <String, dynamic>{
  'appVersion': instance.appVersion,
  'deviceId': instance.deviceId,
  'locale': instance.locale,
  'platform': instance.platform,
  'pushToken': instance.pushToken,
};
