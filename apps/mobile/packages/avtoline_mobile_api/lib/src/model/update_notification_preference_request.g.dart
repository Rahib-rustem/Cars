// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'update_notification_preference_request.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$UpdateNotificationPreferenceRequestCWProxy {
  UpdateNotificationPreferenceRequest enabled(bool enabled);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `UpdateNotificationPreferenceRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// UpdateNotificationPreferenceRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  UpdateNotificationPreferenceRequest call({bool enabled});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfUpdateNotificationPreferenceRequest.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfUpdateNotificationPreferenceRequest.copyWith.fieldName(...)`
class _$UpdateNotificationPreferenceRequestCWProxyImpl
    implements _$UpdateNotificationPreferenceRequestCWProxy {
  const _$UpdateNotificationPreferenceRequestCWProxyImpl(this._value);

  final UpdateNotificationPreferenceRequest _value;

  @override
  UpdateNotificationPreferenceRequest enabled(bool enabled) =>
      this(enabled: enabled);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `UpdateNotificationPreferenceRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// UpdateNotificationPreferenceRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  UpdateNotificationPreferenceRequest call({
    Object? enabled = const $CopyWithPlaceholder(),
  }) {
    return UpdateNotificationPreferenceRequest(
      enabled: enabled == const $CopyWithPlaceholder()
          ? _value.enabled
          // ignore: cast_nullable_to_non_nullable
          : enabled as bool,
    );
  }
}

extension $UpdateNotificationPreferenceRequestCopyWith
    on UpdateNotificationPreferenceRequest {
  /// Returns a callable class that can be used as follows: `instanceOfUpdateNotificationPreferenceRequest.copyWith(...)` or like so:`instanceOfUpdateNotificationPreferenceRequest.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$UpdateNotificationPreferenceRequestCWProxy get copyWith =>
      _$UpdateNotificationPreferenceRequestCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UpdateNotificationPreferenceRequest
_$UpdateNotificationPreferenceRequestFromJson(Map<String, dynamic> json) =>
    $checkedCreate('UpdateNotificationPreferenceRequest', json, (
      $checkedConvert,
    ) {
      $checkKeys(json, requiredKeys: const ['enabled']);
      final val = UpdateNotificationPreferenceRequest(
        enabled: $checkedConvert('enabled', (v) => v as bool),
      );
      return val;
    });

Map<String, dynamic> _$UpdateNotificationPreferenceRequestToJson(
  UpdateNotificationPreferenceRequest instance,
) => <String, dynamic>{'enabled': instance.enabled};
