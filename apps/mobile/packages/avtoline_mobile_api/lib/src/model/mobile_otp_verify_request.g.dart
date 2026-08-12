// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'mobile_otp_verify_request.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$MobileOtpVerifyRequestCWProxy {
  MobileOtpVerifyRequest phone(String phone);

  MobileOtpVerifyRequest code(String code);

  MobileOtpVerifyRequest deviceId(String deviceId);

  MobileOtpVerifyRequest platform(String platform);

  MobileOtpVerifyRequest appVersion(String appVersion);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileOtpVerifyRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileOtpVerifyRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileOtpVerifyRequest call({
    String phone,
    String code,
    String deviceId,
    String platform,
    String appVersion,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfMobileOtpVerifyRequest.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfMobileOtpVerifyRequest.copyWith.fieldName(...)`
class _$MobileOtpVerifyRequestCWProxyImpl
    implements _$MobileOtpVerifyRequestCWProxy {
  const _$MobileOtpVerifyRequestCWProxyImpl(this._value);

  final MobileOtpVerifyRequest _value;

  @override
  MobileOtpVerifyRequest phone(String phone) => this(phone: phone);

  @override
  MobileOtpVerifyRequest code(String code) => this(code: code);

  @override
  MobileOtpVerifyRequest deviceId(String deviceId) => this(deviceId: deviceId);

  @override
  MobileOtpVerifyRequest platform(String platform) => this(platform: platform);

  @override
  MobileOtpVerifyRequest appVersion(String appVersion) =>
      this(appVersion: appVersion);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileOtpVerifyRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileOtpVerifyRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileOtpVerifyRequest call({
    Object? phone = const $CopyWithPlaceholder(),
    Object? code = const $CopyWithPlaceholder(),
    Object? deviceId = const $CopyWithPlaceholder(),
    Object? platform = const $CopyWithPlaceholder(),
    Object? appVersion = const $CopyWithPlaceholder(),
  }) {
    return MobileOtpVerifyRequest(
      phone: phone == const $CopyWithPlaceholder()
          ? _value.phone
          // ignore: cast_nullable_to_non_nullable
          : phone as String,
      code: code == const $CopyWithPlaceholder()
          ? _value.code
          // ignore: cast_nullable_to_non_nullable
          : code as String,
      deviceId: deviceId == const $CopyWithPlaceholder()
          ? _value.deviceId
          // ignore: cast_nullable_to_non_nullable
          : deviceId as String,
      platform: platform == const $CopyWithPlaceholder()
          ? _value.platform
          // ignore: cast_nullable_to_non_nullable
          : platform as String,
      appVersion: appVersion == const $CopyWithPlaceholder()
          ? _value.appVersion
          // ignore: cast_nullable_to_non_nullable
          : appVersion as String,
    );
  }
}

extension $MobileOtpVerifyRequestCopyWith on MobileOtpVerifyRequest {
  /// Returns a callable class that can be used as follows: `instanceOfMobileOtpVerifyRequest.copyWith(...)` or like so:`instanceOfMobileOtpVerifyRequest.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$MobileOtpVerifyRequestCWProxy get copyWith =>
      _$MobileOtpVerifyRequestCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MobileOtpVerifyRequest _$MobileOtpVerifyRequestFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('MobileOtpVerifyRequest', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['phone', 'code', 'deviceId', 'platform', 'appVersion'],
  );
  final val = MobileOtpVerifyRequest(
    phone: $checkedConvert('phone', (v) => v as String),
    code: $checkedConvert('code', (v) => v as String),
    deviceId: $checkedConvert('deviceId', (v) => v as String),
    platform: $checkedConvert('platform', (v) => v as String),
    appVersion: $checkedConvert('appVersion', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$MobileOtpVerifyRequestToJson(
  MobileOtpVerifyRequest instance,
) => <String, dynamic>{
  'phone': instance.phone,
  'code': instance.code,
  'deviceId': instance.deviceId,
  'platform': instance.platform,
  'appVersion': instance.appVersion,
};
