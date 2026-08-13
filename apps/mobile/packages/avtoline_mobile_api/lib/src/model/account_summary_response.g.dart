// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'account_summary_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$AccountSummaryResponseCWProxy {
  AccountSummaryResponse userId(int? userId);

  AccountSummaryResponse phone(String? phone);

  AccountSummaryResponse email(String? email);

  AccountSummaryResponse firstName(String? firstName);

  AccountSummaryResponse lastName(String? lastName);

  AccountSummaryResponse role(AccountSummaryResponseRoleEnum? role);

  AccountSummaryResponse activeListings(int? activeListings);

  AccountSummaryResponse pendingListings(int? pendingListings);

  AccountSummaryResponse totalListings(int? totalListings);

  AccountSummaryResponse canDeleteAccount(bool? canDeleteAccount);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `AccountSummaryResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// AccountSummaryResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  AccountSummaryResponse call({
    int? userId,
    String? phone,
    String? email,
    String? firstName,
    String? lastName,
    AccountSummaryResponseRoleEnum? role,
    int? activeListings,
    int? pendingListings,
    int? totalListings,
    bool? canDeleteAccount,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfAccountSummaryResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfAccountSummaryResponse.copyWith.fieldName(...)`
class _$AccountSummaryResponseCWProxyImpl
    implements _$AccountSummaryResponseCWProxy {
  const _$AccountSummaryResponseCWProxyImpl(this._value);

  final AccountSummaryResponse _value;

  @override
  AccountSummaryResponse userId(int? userId) => this(userId: userId);

  @override
  AccountSummaryResponse phone(String? phone) => this(phone: phone);

  @override
  AccountSummaryResponse email(String? email) => this(email: email);

  @override
  AccountSummaryResponse firstName(String? firstName) =>
      this(firstName: firstName);

  @override
  AccountSummaryResponse lastName(String? lastName) => this(lastName: lastName);

  @override
  AccountSummaryResponse role(AccountSummaryResponseRoleEnum? role) =>
      this(role: role);

  @override
  AccountSummaryResponse activeListings(int? activeListings) =>
      this(activeListings: activeListings);

  @override
  AccountSummaryResponse pendingListings(int? pendingListings) =>
      this(pendingListings: pendingListings);

  @override
  AccountSummaryResponse totalListings(int? totalListings) =>
      this(totalListings: totalListings);

  @override
  AccountSummaryResponse canDeleteAccount(bool? canDeleteAccount) =>
      this(canDeleteAccount: canDeleteAccount);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `AccountSummaryResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// AccountSummaryResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  AccountSummaryResponse call({
    Object? userId = const $CopyWithPlaceholder(),
    Object? phone = const $CopyWithPlaceholder(),
    Object? email = const $CopyWithPlaceholder(),
    Object? firstName = const $CopyWithPlaceholder(),
    Object? lastName = const $CopyWithPlaceholder(),
    Object? role = const $CopyWithPlaceholder(),
    Object? activeListings = const $CopyWithPlaceholder(),
    Object? pendingListings = const $CopyWithPlaceholder(),
    Object? totalListings = const $CopyWithPlaceholder(),
    Object? canDeleteAccount = const $CopyWithPlaceholder(),
  }) {
    return AccountSummaryResponse(
      userId: userId == const $CopyWithPlaceholder()
          ? _value.userId
          // ignore: cast_nullable_to_non_nullable
          : userId as int?,
      phone: phone == const $CopyWithPlaceholder()
          ? _value.phone
          // ignore: cast_nullable_to_non_nullable
          : phone as String?,
      email: email == const $CopyWithPlaceholder()
          ? _value.email
          // ignore: cast_nullable_to_non_nullable
          : email as String?,
      firstName: firstName == const $CopyWithPlaceholder()
          ? _value.firstName
          // ignore: cast_nullable_to_non_nullable
          : firstName as String?,
      lastName: lastName == const $CopyWithPlaceholder()
          ? _value.lastName
          // ignore: cast_nullable_to_non_nullable
          : lastName as String?,
      role: role == const $CopyWithPlaceholder()
          ? _value.role
          // ignore: cast_nullable_to_non_nullable
          : role as AccountSummaryResponseRoleEnum?,
      activeListings: activeListings == const $CopyWithPlaceholder()
          ? _value.activeListings
          // ignore: cast_nullable_to_non_nullable
          : activeListings as int?,
      pendingListings: pendingListings == const $CopyWithPlaceholder()
          ? _value.pendingListings
          // ignore: cast_nullable_to_non_nullable
          : pendingListings as int?,
      totalListings: totalListings == const $CopyWithPlaceholder()
          ? _value.totalListings
          // ignore: cast_nullable_to_non_nullable
          : totalListings as int?,
      canDeleteAccount: canDeleteAccount == const $CopyWithPlaceholder()
          ? _value.canDeleteAccount
          // ignore: cast_nullable_to_non_nullable
          : canDeleteAccount as bool?,
    );
  }
}

extension $AccountSummaryResponseCopyWith on AccountSummaryResponse {
  /// Returns a callable class that can be used as follows: `instanceOfAccountSummaryResponse.copyWith(...)` or like so:`instanceOfAccountSummaryResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$AccountSummaryResponseCWProxy get copyWith =>
      _$AccountSummaryResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AccountSummaryResponse _$AccountSummaryResponseFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AccountSummaryResponse', json, ($checkedConvert) {
  final val = AccountSummaryResponse(
    userId: $checkedConvert('userId', (v) => (v as num?)?.toInt()),
    phone: $checkedConvert('phone', (v) => v as String?),
    email: $checkedConvert('email', (v) => v as String?),
    firstName: $checkedConvert('firstName', (v) => v as String?),
    lastName: $checkedConvert('lastName', (v) => v as String?),
    role: $checkedConvert(
      'role',
      (v) => $enumDecodeNullable(_$AccountSummaryResponseRoleEnumEnumMap, v),
    ),
    activeListings: $checkedConvert(
      'activeListings',
      (v) => (v as num?)?.toInt(),
    ),
    pendingListings: $checkedConvert(
      'pendingListings',
      (v) => (v as num?)?.toInt(),
    ),
    totalListings: $checkedConvert(
      'totalListings',
      (v) => (v as num?)?.toInt(),
    ),
    canDeleteAccount: $checkedConvert('canDeleteAccount', (v) => v as bool?),
  );
  return val;
});

Map<String, dynamic> _$AccountSummaryResponseToJson(
  AccountSummaryResponse instance,
) => <String, dynamic>{
  'userId': ?instance.userId,
  'phone': ?instance.phone,
  'email': ?instance.email,
  'firstName': ?instance.firstName,
  'lastName': ?instance.lastName,
  'role': ?_$AccountSummaryResponseRoleEnumEnumMap[instance.role],
  'activeListings': ?instance.activeListings,
  'pendingListings': ?instance.pendingListings,
  'totalListings': ?instance.totalListings,
  'canDeleteAccount': ?instance.canDeleteAccount,
};

const _$AccountSummaryResponseRoleEnumEnumMap = {
  AccountSummaryResponseRoleEnum.BUYER: 'BUYER',
  AccountSummaryResponseRoleEnum.DEALER: 'DEALER',
  AccountSummaryResponseRoleEnum.ADMIN: 'ADMIN',
};
