//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'auth_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AuthResponse {
  /// Returns a new [AuthResponse] instance.
  AuthResponse({
    this.dealerId,

    this.email,

    this.firstName,

    this.isSuperAdmin,

    this.lastName,

    this.permissions,

    this.phone,

    this.role,

    this.token,

    this.userId,
  });

  @JsonKey(name: r'dealerId', required: false, includeIfNull: false)
  final int? dealerId;

  @JsonKey(name: r'email', required: false, includeIfNull: false)
  final String? email;

  @JsonKey(name: r'firstName', required: false, includeIfNull: false)
  final String? firstName;

  @JsonKey(name: r'isSuperAdmin', required: false, includeIfNull: false)
  final bool? isSuperAdmin;

  @JsonKey(name: r'lastName', required: false, includeIfNull: false)
  final String? lastName;

  @JsonKey(name: r'permissions', required: false, includeIfNull: false)
  final List<String>? permissions;

  @JsonKey(name: r'phone', required: false, includeIfNull: false)
  final String? phone;

  @JsonKey(name: r'role', required: false, includeIfNull: false)
  final AuthResponseRoleEnum? role;

  @Deprecated('token has been deprecated')
  @JsonKey(name: r'token', required: false, includeIfNull: false)
  final String? token;

  @JsonKey(name: r'userId', required: false, includeIfNull: false)
  final int? userId;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AuthResponse &&
          other.dealerId == dealerId &&
          other.email == email &&
          other.firstName == firstName &&
          other.isSuperAdmin == isSuperAdmin &&
          other.lastName == lastName &&
          other.permissions == permissions &&
          other.phone == phone &&
          other.role == role &&
          other.token == token &&
          other.userId == userId;

  @override
  int get hashCode =>
      dealerId.hashCode +
      email.hashCode +
      firstName.hashCode +
      isSuperAdmin.hashCode +
      lastName.hashCode +
      permissions.hashCode +
      phone.hashCode +
      role.hashCode +
      token.hashCode +
      userId.hashCode;

  factory AuthResponse.fromJson(Map<String, dynamic> json) =>
      _$AuthResponseFromJson(json);

  Map<String, dynamic> toJson() => _$AuthResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum AuthResponseRoleEnum {
  @JsonValue(r'BUYER')
  BUYER(r'BUYER'),
  @JsonValue(r'DEALER')
  DEALER(r'DEALER'),
  @JsonValue(r'ADMIN')
  ADMIN(r'ADMIN');

  const AuthResponseRoleEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
