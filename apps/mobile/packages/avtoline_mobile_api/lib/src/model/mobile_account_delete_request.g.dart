// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'mobile_account_delete_request.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$MobileAccountDeleteRequestCWProxy {
  MobileAccountDeleteRequest code(String code);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileAccountDeleteRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileAccountDeleteRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileAccountDeleteRequest call({String code});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfMobileAccountDeleteRequest.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfMobileAccountDeleteRequest.copyWith.fieldName(...)`
class _$MobileAccountDeleteRequestCWProxyImpl
    implements _$MobileAccountDeleteRequestCWProxy {
  const _$MobileAccountDeleteRequestCWProxyImpl(this._value);

  final MobileAccountDeleteRequest _value;

  @override
  MobileAccountDeleteRequest code(String code) => this(code: code);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileAccountDeleteRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileAccountDeleteRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileAccountDeleteRequest call({
    Object? code = const $CopyWithPlaceholder(),
  }) {
    return MobileAccountDeleteRequest(
      code: code == const $CopyWithPlaceholder()
          ? _value.code
          // ignore: cast_nullable_to_non_nullable
          : code as String,
    );
  }
}

extension $MobileAccountDeleteRequestCopyWith on MobileAccountDeleteRequest {
  /// Returns a callable class that can be used as follows: `instanceOfMobileAccountDeleteRequest.copyWith(...)` or like so:`instanceOfMobileAccountDeleteRequest.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$MobileAccountDeleteRequestCWProxy get copyWith =>
      _$MobileAccountDeleteRequestCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MobileAccountDeleteRequest _$MobileAccountDeleteRequestFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('MobileAccountDeleteRequest', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['code']);
  final val = MobileAccountDeleteRequest(
    code: $checkedConvert('code', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$MobileAccountDeleteRequestToJson(
  MobileAccountDeleteRequest instance,
) => <String, dynamic>{'code': instance.code};
