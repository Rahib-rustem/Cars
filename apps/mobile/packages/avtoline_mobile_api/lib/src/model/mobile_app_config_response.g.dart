// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'mobile_app_config_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$MobileAppConfigResponseCWProxy {
  MobileAppConfigResponse platform(String? platform);

  MobileAppConfigResponse minimumSupportedVersion(
    String? minimumSupportedVersion,
  );

  MobileAppConfigResponse updateRequired(bool? updateRequired);

  MobileAppConfigResponse maintenance(bool? maintenance);

  MobileAppConfigResponse maintenanceMessage(String? maintenanceMessage);

  MobileAppConfigResponse storeUrl(String? storeUrl);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileAppConfigResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileAppConfigResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileAppConfigResponse call({
    String? platform,
    String? minimumSupportedVersion,
    bool? updateRequired,
    bool? maintenance,
    String? maintenanceMessage,
    String? storeUrl,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfMobileAppConfigResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfMobileAppConfigResponse.copyWith.fieldName(...)`
class _$MobileAppConfigResponseCWProxyImpl
    implements _$MobileAppConfigResponseCWProxy {
  const _$MobileAppConfigResponseCWProxyImpl(this._value);

  final MobileAppConfigResponse _value;

  @override
  MobileAppConfigResponse platform(String? platform) =>
      this(platform: platform);

  @override
  MobileAppConfigResponse minimumSupportedVersion(
    String? minimumSupportedVersion,
  ) => this(minimumSupportedVersion: minimumSupportedVersion);

  @override
  MobileAppConfigResponse updateRequired(bool? updateRequired) =>
      this(updateRequired: updateRequired);

  @override
  MobileAppConfigResponse maintenance(bool? maintenance) =>
      this(maintenance: maintenance);

  @override
  MobileAppConfigResponse maintenanceMessage(String? maintenanceMessage) =>
      this(maintenanceMessage: maintenanceMessage);

  @override
  MobileAppConfigResponse storeUrl(String? storeUrl) =>
      this(storeUrl: storeUrl);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileAppConfigResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileAppConfigResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileAppConfigResponse call({
    Object? platform = const $CopyWithPlaceholder(),
    Object? minimumSupportedVersion = const $CopyWithPlaceholder(),
    Object? updateRequired = const $CopyWithPlaceholder(),
    Object? maintenance = const $CopyWithPlaceholder(),
    Object? maintenanceMessage = const $CopyWithPlaceholder(),
    Object? storeUrl = const $CopyWithPlaceholder(),
  }) {
    return MobileAppConfigResponse(
      platform: platform == const $CopyWithPlaceholder()
          ? _value.platform
          // ignore: cast_nullable_to_non_nullable
          : platform as String?,
      minimumSupportedVersion:
          minimumSupportedVersion == const $CopyWithPlaceholder()
          ? _value.minimumSupportedVersion
          // ignore: cast_nullable_to_non_nullable
          : minimumSupportedVersion as String?,
      updateRequired: updateRequired == const $CopyWithPlaceholder()
          ? _value.updateRequired
          // ignore: cast_nullable_to_non_nullable
          : updateRequired as bool?,
      maintenance: maintenance == const $CopyWithPlaceholder()
          ? _value.maintenance
          // ignore: cast_nullable_to_non_nullable
          : maintenance as bool?,
      maintenanceMessage: maintenanceMessage == const $CopyWithPlaceholder()
          ? _value.maintenanceMessage
          // ignore: cast_nullable_to_non_nullable
          : maintenanceMessage as String?,
      storeUrl: storeUrl == const $CopyWithPlaceholder()
          ? _value.storeUrl
          // ignore: cast_nullable_to_non_nullable
          : storeUrl as String?,
    );
  }
}

extension $MobileAppConfigResponseCopyWith on MobileAppConfigResponse {
  /// Returns a callable class that can be used as follows: `instanceOfMobileAppConfigResponse.copyWith(...)` or like so:`instanceOfMobileAppConfigResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$MobileAppConfigResponseCWProxy get copyWith =>
      _$MobileAppConfigResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MobileAppConfigResponse _$MobileAppConfigResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('MobileAppConfigResponse', json, ($checkedConvert) {
  final val = MobileAppConfigResponse(
    platform: $checkedConvert('platform', (v) => v as String?),
    minimumSupportedVersion: $checkedConvert(
      'minimumSupportedVersion',
      (v) => v as String?,
    ),
    updateRequired: $checkedConvert('updateRequired', (v) => v as bool?),
    maintenance: $checkedConvert('maintenance', (v) => v as bool?),
    maintenanceMessage: $checkedConvert(
      'maintenanceMessage',
      (v) => v as String?,
    ),
    storeUrl: $checkedConvert('storeUrl', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$MobileAppConfigResponseToJson(
  MobileAppConfigResponse instance,
) => <String, dynamic>{
  'platform': ?instance.platform,
  'minimumSupportedVersion': ?instance.minimumSupportedVersion,
  'updateRequired': ?instance.updateRequired,
  'maintenance': ?instance.maintenance,
  'maintenanceMessage': ?instance.maintenanceMessage,
  'storeUrl': ?instance.storeUrl,
};
