// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'mobile_app_config_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$MobileAppConfigResponseCWProxy {
  MobileAppConfigResponse maintenance(bool? maintenance);

  MobileAppConfigResponse maintenanceMessage(String? maintenanceMessage);

  MobileAppConfigResponse minimumSupportedVersion(
    String? minimumSupportedVersion,
  );

  MobileAppConfigResponse platform(String? platform);

  MobileAppConfigResponse storeUrl(String? storeUrl);

  MobileAppConfigResponse updateRequired(bool? updateRequired);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileAppConfigResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileAppConfigResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileAppConfigResponse call({
    bool? maintenance,
    String? maintenanceMessage,
    String? minimumSupportedVersion,
    String? platform,
    String? storeUrl,
    bool? updateRequired,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfMobileAppConfigResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfMobileAppConfigResponse.copyWith.fieldName(...)`
class _$MobileAppConfigResponseCWProxyImpl
    implements _$MobileAppConfigResponseCWProxy {
  const _$MobileAppConfigResponseCWProxyImpl(this._value);

  final MobileAppConfigResponse _value;

  @override
  MobileAppConfigResponse maintenance(bool? maintenance) =>
      this(maintenance: maintenance);

  @override
  MobileAppConfigResponse maintenanceMessage(String? maintenanceMessage) =>
      this(maintenanceMessage: maintenanceMessage);

  @override
  MobileAppConfigResponse minimumSupportedVersion(
    String? minimumSupportedVersion,
  ) => this(minimumSupportedVersion: minimumSupportedVersion);

  @override
  MobileAppConfigResponse platform(String? platform) =>
      this(platform: platform);

  @override
  MobileAppConfigResponse storeUrl(String? storeUrl) =>
      this(storeUrl: storeUrl);

  @override
  MobileAppConfigResponse updateRequired(bool? updateRequired) =>
      this(updateRequired: updateRequired);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileAppConfigResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileAppConfigResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileAppConfigResponse call({
    Object? maintenance = const $CopyWithPlaceholder(),
    Object? maintenanceMessage = const $CopyWithPlaceholder(),
    Object? minimumSupportedVersion = const $CopyWithPlaceholder(),
    Object? platform = const $CopyWithPlaceholder(),
    Object? storeUrl = const $CopyWithPlaceholder(),
    Object? updateRequired = const $CopyWithPlaceholder(),
  }) {
    return MobileAppConfigResponse(
      maintenance: maintenance == const $CopyWithPlaceholder()
          ? _value.maintenance
          // ignore: cast_nullable_to_non_nullable
          : maintenance as bool?,
      maintenanceMessage: maintenanceMessage == const $CopyWithPlaceholder()
          ? _value.maintenanceMessage
          // ignore: cast_nullable_to_non_nullable
          : maintenanceMessage as String?,
      minimumSupportedVersion:
          minimumSupportedVersion == const $CopyWithPlaceholder()
          ? _value.minimumSupportedVersion
          // ignore: cast_nullable_to_non_nullable
          : minimumSupportedVersion as String?,
      platform: platform == const $CopyWithPlaceholder()
          ? _value.platform
          // ignore: cast_nullable_to_non_nullable
          : platform as String?,
      storeUrl: storeUrl == const $CopyWithPlaceholder()
          ? _value.storeUrl
          // ignore: cast_nullable_to_non_nullable
          : storeUrl as String?,
      updateRequired: updateRequired == const $CopyWithPlaceholder()
          ? _value.updateRequired
          // ignore: cast_nullable_to_non_nullable
          : updateRequired as bool?,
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
    maintenance: $checkedConvert('maintenance', (v) => v as bool?),
    maintenanceMessage: $checkedConvert(
      'maintenanceMessage',
      (v) => v as String?,
    ),
    minimumSupportedVersion: $checkedConvert(
      'minimumSupportedVersion',
      (v) => v as String?,
    ),
    platform: $checkedConvert('platform', (v) => v as String?),
    storeUrl: $checkedConvert('storeUrl', (v) => v as String?),
    updateRequired: $checkedConvert('updateRequired', (v) => v as bool?),
  );
  return val;
});

Map<String, dynamic> _$MobileAppConfigResponseToJson(
  MobileAppConfigResponse instance,
) => <String, dynamic>{
  'maintenance': ?instance.maintenance,
  'maintenanceMessage': ?instance.maintenanceMessage,
  'minimumSupportedVersion': ?instance.minimumSupportedVersion,
  'platform': ?instance.platform,
  'storeUrl': ?instance.storeUrl,
  'updateRequired': ?instance.updateRequired,
};
