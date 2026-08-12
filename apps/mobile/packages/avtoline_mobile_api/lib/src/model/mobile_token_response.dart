//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:avtoline_mobile_api/src/model/auth_response.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'mobile_token_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MobileTokenResponse {
  /// Returns a new [MobileTokenResponse] instance.
  MobileTokenResponse({
    this.tokenType,

    this.accessToken,

    this.accessTokenExpiresInSeconds,

    this.refreshToken,

    this.user,
  });

  @JsonKey(name: r'tokenType', required: false, includeIfNull: false)
  final String? tokenType;

  @JsonKey(name: r'accessToken', required: false, includeIfNull: false)
  final String? accessToken;

  @JsonKey(
    name: r'accessTokenExpiresInSeconds',
    required: false,
    includeIfNull: false,
  )
  final int? accessTokenExpiresInSeconds;

  @JsonKey(name: r'refreshToken', required: false, includeIfNull: false)
  final String? refreshToken;

  @JsonKey(name: r'user', required: false, includeIfNull: false)
  final AuthResponse? user;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MobileTokenResponse &&
          other.tokenType == tokenType &&
          other.accessToken == accessToken &&
          other.accessTokenExpiresInSeconds == accessTokenExpiresInSeconds &&
          other.refreshToken == refreshToken &&
          other.user == user;

  @override
  int get hashCode =>
      tokenType.hashCode +
      accessToken.hashCode +
      accessTokenExpiresInSeconds.hashCode +
      refreshToken.hashCode +
      user.hashCode;

  factory MobileTokenResponse.fromJson(Map<String, dynamic> json) =>
      _$MobileTokenResponseFromJson(json);

  Map<String, dynamic> toJson() => _$MobileTokenResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
