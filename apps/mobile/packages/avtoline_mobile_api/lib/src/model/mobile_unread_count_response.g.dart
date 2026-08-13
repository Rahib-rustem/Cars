// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'mobile_unread_count_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$MobileUnreadCountResponseCWProxy {
  MobileUnreadCountResponse count(int? count);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileUnreadCountResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileUnreadCountResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileUnreadCountResponse call({int? count});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfMobileUnreadCountResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfMobileUnreadCountResponse.copyWith.fieldName(...)`
class _$MobileUnreadCountResponseCWProxyImpl
    implements _$MobileUnreadCountResponseCWProxy {
  const _$MobileUnreadCountResponseCWProxyImpl(this._value);

  final MobileUnreadCountResponse _value;

  @override
  MobileUnreadCountResponse count(int? count) => this(count: count);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileUnreadCountResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileUnreadCountResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileUnreadCountResponse call({
    Object? count = const $CopyWithPlaceholder(),
  }) {
    return MobileUnreadCountResponse(
      count: count == const $CopyWithPlaceholder()
          ? _value.count
          // ignore: cast_nullable_to_non_nullable
          : count as int?,
    );
  }
}

extension $MobileUnreadCountResponseCopyWith on MobileUnreadCountResponse {
  /// Returns a callable class that can be used as follows: `instanceOfMobileUnreadCountResponse.copyWith(...)` or like so:`instanceOfMobileUnreadCountResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$MobileUnreadCountResponseCWProxy get copyWith =>
      _$MobileUnreadCountResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MobileUnreadCountResponse _$MobileUnreadCountResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('MobileUnreadCountResponse', json, ($checkedConvert) {
  final val = MobileUnreadCountResponse(
    count: $checkedConvert('count', (v) => (v as num?)?.toInt()),
  );
  return val;
});

Map<String, dynamic> _$MobileUnreadCountResponseToJson(
  MobileUnreadCountResponse instance,
) => <String, dynamic>{'count': ?instance.count};
