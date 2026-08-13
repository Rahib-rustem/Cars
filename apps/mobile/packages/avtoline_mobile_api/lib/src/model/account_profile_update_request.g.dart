// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'account_profile_update_request.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$AccountProfileUpdateRequestCWProxy {
  AccountProfileUpdateRequest firstName(String? firstName);

  AccountProfileUpdateRequest lastName(String? lastName);

  AccountProfileUpdateRequest email(String? email);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `AccountProfileUpdateRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// AccountProfileUpdateRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  AccountProfileUpdateRequest call({
    String? firstName,
    String? lastName,
    String? email,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfAccountProfileUpdateRequest.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfAccountProfileUpdateRequest.copyWith.fieldName(...)`
class _$AccountProfileUpdateRequestCWProxyImpl
    implements _$AccountProfileUpdateRequestCWProxy {
  const _$AccountProfileUpdateRequestCWProxyImpl(this._value);

  final AccountProfileUpdateRequest _value;

  @override
  AccountProfileUpdateRequest firstName(String? firstName) =>
      this(firstName: firstName);

  @override
  AccountProfileUpdateRequest lastName(String? lastName) =>
      this(lastName: lastName);

  @override
  AccountProfileUpdateRequest email(String? email) => this(email: email);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `AccountProfileUpdateRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// AccountProfileUpdateRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  AccountProfileUpdateRequest call({
    Object? firstName = const $CopyWithPlaceholder(),
    Object? lastName = const $CopyWithPlaceholder(),
    Object? email = const $CopyWithPlaceholder(),
  }) {
    return AccountProfileUpdateRequest(
      firstName: firstName == const $CopyWithPlaceholder()
          ? _value.firstName
          // ignore: cast_nullable_to_non_nullable
          : firstName as String?,
      lastName: lastName == const $CopyWithPlaceholder()
          ? _value.lastName
          // ignore: cast_nullable_to_non_nullable
          : lastName as String?,
      email: email == const $CopyWithPlaceholder()
          ? _value.email
          // ignore: cast_nullable_to_non_nullable
          : email as String?,
    );
  }
}

extension $AccountProfileUpdateRequestCopyWith on AccountProfileUpdateRequest {
  /// Returns a callable class that can be used as follows: `instanceOfAccountProfileUpdateRequest.copyWith(...)` or like so:`instanceOfAccountProfileUpdateRequest.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$AccountProfileUpdateRequestCWProxy get copyWith =>
      _$AccountProfileUpdateRequestCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AccountProfileUpdateRequest _$AccountProfileUpdateRequestFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AccountProfileUpdateRequest', json, ($checkedConvert) {
  final val = AccountProfileUpdateRequest(
    firstName: $checkedConvert('firstName', (v) => v as String?),
    lastName: $checkedConvert('lastName', (v) => v as String?),
    email: $checkedConvert('email', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$AccountProfileUpdateRequestToJson(
  AccountProfileUpdateRequest instance,
) => <String, dynamic>{
  'firstName': ?instance.firstName,
  'lastName': ?instance.lastName,
  'email': ?instance.email,
};
