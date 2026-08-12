// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'mobile_token_response.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$MobileTokenResponseCWProxy {
  MobileTokenResponse tokenType(String? tokenType);

  MobileTokenResponse accessToken(String? accessToken);

  MobileTokenResponse accessTokenExpiresInSeconds(
    int? accessTokenExpiresInSeconds,
  );

  MobileTokenResponse refreshToken(String? refreshToken);

  MobileTokenResponse user(AuthResponse? user);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileTokenResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileTokenResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileTokenResponse call({
    String? tokenType,
    String? accessToken,
    int? accessTokenExpiresInSeconds,
    String? refreshToken,
    AuthResponse? user,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfMobileTokenResponse.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfMobileTokenResponse.copyWith.fieldName(...)`
class _$MobileTokenResponseCWProxyImpl implements _$MobileTokenResponseCWProxy {
  const _$MobileTokenResponseCWProxyImpl(this._value);

  final MobileTokenResponse _value;

  @override
  MobileTokenResponse tokenType(String? tokenType) =>
      this(tokenType: tokenType);

  @override
  MobileTokenResponse accessToken(String? accessToken) =>
      this(accessToken: accessToken);

  @override
  MobileTokenResponse accessTokenExpiresInSeconds(
    int? accessTokenExpiresInSeconds,
  ) => this(accessTokenExpiresInSeconds: accessTokenExpiresInSeconds);

  @override
  MobileTokenResponse refreshToken(String? refreshToken) =>
      this(refreshToken: refreshToken);

  @override
  MobileTokenResponse user(AuthResponse? user) => this(user: user);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MobileTokenResponse(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MobileTokenResponse(...).copyWith(id: 12, name: "My name")
  /// ````
  MobileTokenResponse call({
    Object? tokenType = const $CopyWithPlaceholder(),
    Object? accessToken = const $CopyWithPlaceholder(),
    Object? accessTokenExpiresInSeconds = const $CopyWithPlaceholder(),
    Object? refreshToken = const $CopyWithPlaceholder(),
    Object? user = const $CopyWithPlaceholder(),
  }) {
    return MobileTokenResponse(
      tokenType: tokenType == const $CopyWithPlaceholder()
          ? _value.tokenType
          // ignore: cast_nullable_to_non_nullable
          : tokenType as String?,
      accessToken: accessToken == const $CopyWithPlaceholder()
          ? _value.accessToken
          // ignore: cast_nullable_to_non_nullable
          : accessToken as String?,
      accessTokenExpiresInSeconds:
          accessTokenExpiresInSeconds == const $CopyWithPlaceholder()
          ? _value.accessTokenExpiresInSeconds
          // ignore: cast_nullable_to_non_nullable
          : accessTokenExpiresInSeconds as int?,
      refreshToken: refreshToken == const $CopyWithPlaceholder()
          ? _value.refreshToken
          // ignore: cast_nullable_to_non_nullable
          : refreshToken as String?,
      user: user == const $CopyWithPlaceholder()
          ? _value.user
          // ignore: cast_nullable_to_non_nullable
          : user as AuthResponse?,
    );
  }
}

extension $MobileTokenResponseCopyWith on MobileTokenResponse {
  /// Returns a callable class that can be used as follows: `instanceOfMobileTokenResponse.copyWith(...)` or like so:`instanceOfMobileTokenResponse.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$MobileTokenResponseCWProxy get copyWith =>
      _$MobileTokenResponseCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MobileTokenResponse _$MobileTokenResponseFromJson(Map<String, dynamic> json) =>
    $checkedCreate('MobileTokenResponse', json, ($checkedConvert) {
      final val = MobileTokenResponse(
        tokenType: $checkedConvert('tokenType', (v) => v as String?),
        accessToken: $checkedConvert('accessToken', (v) => v as String?),
        accessTokenExpiresInSeconds: $checkedConvert(
          'accessTokenExpiresInSeconds',
          (v) => (v as num?)?.toInt(),
        ),
        refreshToken: $checkedConvert('refreshToken', (v) => v as String?),
        user: $checkedConvert(
          'user',
          (v) => v == null
              ? null
              : AuthResponse.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$MobileTokenResponseToJson(
  MobileTokenResponse instance,
) => <String, dynamic>{
  'tokenType': ?instance.tokenType,
  'accessToken': ?instance.accessToken,
  'accessTokenExpiresInSeconds': ?instance.accessTokenExpiresInSeconds,
  'refreshToken': ?instance.refreshToken,
  'user': ?instance.user?.toJson(),
};
