// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'mobile_refresh_request.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$MobileRefreshRequestCWProxy {
  MobileRefreshRequest refreshToken(String refreshToken);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileRefreshRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileRefreshRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileRefreshRequest call({String refreshToken});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfMobileRefreshRequest.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfMobileRefreshRequest.copyWith.fieldName(...)`
class _$MobileRefreshRequestCWProxyImpl
    implements _$MobileRefreshRequestCWProxy {
  const _$MobileRefreshRequestCWProxyImpl(this._value);

  final MobileRefreshRequest _value;

  @override
  MobileRefreshRequest refreshToken(String refreshToken) =>
      this(refreshToken: refreshToken);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileRefreshRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileRefreshRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileRefreshRequest call({
    Object? refreshToken = const $CopyWithPlaceholder(),
  }) {
    return MobileRefreshRequest(
      refreshToken: refreshToken == const $CopyWithPlaceholder()
          ? _value.refreshToken
          // ignore: cast_nullable_to_non_nullable
          : refreshToken as String,
    );
  }
}

extension $MobileRefreshRequestCopyWith on MobileRefreshRequest {
  /// Returns a callable class that can be used as follows: `instanceOfMobileRefreshRequest.copyWith(...)` or like so:`instanceOfMobileRefreshRequest.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$MobileRefreshRequestCWProxy get copyWith =>
      _$MobileRefreshRequestCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MobileRefreshRequest _$MobileRefreshRequestFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('MobileRefreshRequest', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['refreshToken']);
  final val = MobileRefreshRequest(
    refreshToken: $checkedConvert('refreshToken', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$MobileRefreshRequestToJson(
  MobileRefreshRequest instance,
) => <String, dynamic>{'refreshToken': instance.refreshToken};
