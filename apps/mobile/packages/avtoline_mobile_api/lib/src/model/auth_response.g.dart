// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'auth_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$AuthResponseCWProxy {
  AuthResponse dealerId(int? dealerId);

  AuthResponse email(String? email);

  AuthResponse firstName(String? firstName);

  AuthResponse isSuperAdmin(bool? isSuperAdmin);

  AuthResponse lastName(String? lastName);

  AuthResponse permissions(List<String>? permissions);

  AuthResponse phone(String? phone);

  AuthResponse role(AuthResponseRoleEnum? role);

  AuthResponse token(String? token);

  AuthResponse userId(int? userId);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `AuthResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// AuthResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  AuthResponse call({
    int? dealerId,
    String? email,
    String? firstName,
    bool? isSuperAdmin,
    String? lastName,
    List<String>? permissions,
    String? phone,
    AuthResponseRoleEnum? role,
    String? token,
    int? userId,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfAuthResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfAuthResponse.copyWith.fieldName(...)`
class _$AuthResponseCWProxyImpl implements _$AuthResponseCWProxy {
  const _$AuthResponseCWProxyImpl(this._value);

  final AuthResponse _value;

  @override
  AuthResponse dealerId(int? dealerId) => this(dealerId: dealerId);

  @override
  AuthResponse email(String? email) => this(email: email);

  @override
  AuthResponse firstName(String? firstName) => this(firstName: firstName);

  @override
  AuthResponse isSuperAdmin(bool? isSuperAdmin) =>
      this(isSuperAdmin: isSuperAdmin);

  @override
  AuthResponse lastName(String? lastName) => this(lastName: lastName);

  @override
  AuthResponse permissions(List<String>? permissions) =>
      this(permissions: permissions);

  @override
  AuthResponse phone(String? phone) => this(phone: phone);

  @override
  AuthResponse role(AuthResponseRoleEnum? role) => this(role: role);

  @override
  AuthResponse token(String? token) => this(token: token);

  @override
  AuthResponse userId(int? userId) => this(userId: userId);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `AuthResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// AuthResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  AuthResponse call({
    Object? dealerId = const $CopyWithPlaceholder(),
    Object? email = const $CopyWithPlaceholder(),
    Object? firstName = const $CopyWithPlaceholder(),
    Object? isSuperAdmin = const $CopyWithPlaceholder(),
    Object? lastName = const $CopyWithPlaceholder(),
    Object? permissions = const $CopyWithPlaceholder(),
    Object? phone = const $CopyWithPlaceholder(),
    Object? role = const $CopyWithPlaceholder(),
    Object? token = const $CopyWithPlaceholder(),
    Object? userId = const $CopyWithPlaceholder(),
  }) {
    return AuthResponse(
      dealerId: dealerId == const $CopyWithPlaceholder()
          ? _value.dealerId
          // ignore: cast_nullable_to_non_nullable
          : dealerId as int?,
      email: email == const $CopyWithPlaceholder()
          ? _value.email
          // ignore: cast_nullable_to_non_nullable
          : email as String?,
      firstName: firstName == const $CopyWithPlaceholder()
          ? _value.firstName
          // ignore: cast_nullable_to_non_nullable
          : firstName as String?,
      isSuperAdmin: isSuperAdmin == const $CopyWithPlaceholder()
          ? _value.isSuperAdmin
          // ignore: cast_nullable_to_non_nullable
          : isSuperAdmin as bool?,
      lastName: lastName == const $CopyWithPlaceholder()
          ? _value.lastName
          // ignore: cast_nullable_to_non_nullable
          : lastName as String?,
      permissions: permissions == const $CopyWithPlaceholder()
          ? _value.permissions
          // ignore: cast_nullable_to_non_nullable
          : permissions as List<String>?,
      phone: phone == const $CopyWithPlaceholder()
          ? _value.phone
          // ignore: cast_nullable_to_non_nullable
          : phone as String?,
      role: role == const $CopyWithPlaceholder()
          ? _value.role
          // ignore: cast_nullable_to_non_nullable
          : role as AuthResponseRoleEnum?,
      token: token == const $CopyWithPlaceholder()
          ? _value.token
          // ignore: cast_nullable_to_non_nullable
          : token as String?,
      userId: userId == const $CopyWithPlaceholder()
          ? _value.userId
          // ignore: cast_nullable_to_non_nullable
          : userId as int?,
    );
  }
}

extension $AuthResponseCopyWith on AuthResponse {
  /// Returns a callable class that can be used as follows: `instanceOfAuthResponse.copyWith(...)` or like so:`instanceOfAuthResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$AuthResponseCWProxy get copyWith => _$AuthResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AuthResponse _$AuthResponseFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AuthResponse', json, ($checkedConvert) {
      final val = AuthResponse(
        dealerId: $checkedConvert('dealerId', (v) => (v as num?)?.toInt()),
        email: $checkedConvert('email', (v) => v as String?),
        firstName: $checkedConvert('firstName', (v) => v as String?),
        isSuperAdmin: $checkedConvert('isSuperAdmin', (v) => v as bool?),
        lastName: $checkedConvert('lastName', (v) => v as String?),
        permissions: $checkedConvert(
          'permissions',
          (v) => (v as List<dynamic>?)?.map((e) => e as String).toList(),
        ),
        phone: $checkedConvert('phone', (v) => v as String?),
        role: $checkedConvert(
          'role',
          (v) => $enumDecodeNullable(_$AuthResponseRoleEnumEnumMap, v),
        ),
        token: $checkedConvert('token', (v) => v as String?),
        userId: $checkedConvert('userId', (v) => (v as num?)?.toInt()),
      );
      return val;
    });

Map<String, dynamic> _$AuthResponseToJson(AuthResponse instance) =>
    <String, dynamic>{
      'dealerId': ?instance.dealerId,
      'email': ?instance.email,
      'firstName': ?instance.firstName,
      'isSuperAdmin': ?instance.isSuperAdmin,
      'lastName': ?instance.lastName,
      'permissions': ?instance.permissions,
      'phone': ?instance.phone,
      'role': ?_$AuthResponseRoleEnumEnumMap[instance.role],
      'token': ?instance.token,
      'userId': ?instance.userId,
    };

const _$AuthResponseRoleEnumEnumMap = {
  AuthResponseRoleEnum.BUYER: 'BUYER',
  AuthResponseRoleEnum.DEALER: 'DEALER',
  AuthResponseRoleEnum.ADMIN: 'ADMIN',
};
