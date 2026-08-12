// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'mobile_contact_phone_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$MobileContactPhoneResponseCWProxy {
  MobileContactPhoneResponse phone(String? phone);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileContactPhoneResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileContactPhoneResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileContactPhoneResponse call({String? phone});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfMobileContactPhoneResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfMobileContactPhoneResponse.copyWith.fieldName(...)`
class _$MobileContactPhoneResponseCWProxyImpl
    implements _$MobileContactPhoneResponseCWProxy {
  const _$MobileContactPhoneResponseCWProxyImpl(this._value);

  final MobileContactPhoneResponse _value;

  @override
  MobileContactPhoneResponse phone(String? phone) => this(phone: phone);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileContactPhoneResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileContactPhoneResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileContactPhoneResponse call({
    Object? phone = const $CopyWithPlaceholder(),
  }) {
    return MobileContactPhoneResponse(
      phone: phone == const $CopyWithPlaceholder()
          ? _value.phone
          // ignore: cast_nullable_to_non_nullable
          : phone as String?,
    );
  }
}

extension $MobileContactPhoneResponseCopyWith on MobileContactPhoneResponse {
  /// Returns a callable class that can be used as follows: `instanceOfMobileContactPhoneResponse.copyWith(...)` or like so:`instanceOfMobileContactPhoneResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$MobileContactPhoneResponseCWProxy get copyWith =>
      _$MobileContactPhoneResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MobileContactPhoneResponse _$MobileContactPhoneResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('MobileContactPhoneResponse', json, ($checkedConvert) {
  final val = MobileContactPhoneResponse(
    phone: $checkedConvert('phone', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$MobileContactPhoneResponseToJson(
  MobileContactPhoneResponse instance,
) => <String, dynamic>{'phone': ?instance.phone};
