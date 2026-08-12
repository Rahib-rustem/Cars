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
    this.token,

    this.userId,

    this.email,

    this.firstName,

    this.lastName,

    this.phone,

    this.role,

    this.dealerId,

    this.isSuperAdmin,

    this.permissions,
  });

  @Deprecated('token has been deprecated')
  @JsonKey(name: r'token', required: false, includeIfNull: false)
  final String? token;

  @JsonKey(name: r'userId', required: false, includeIfNull: false)
  final int? userId;

  @JsonKey(name: r'email', required: false, includeIfNull: false)
  final String? email;

  @JsonKey(name: r'firstName', required: false, includeIfNull: false)
  final String? firstName;

  @JsonKey(name: r'lastName', required: false, includeIfNull: false)
  final String? lastName;

  @JsonKey(name: r'phone', required: false, includeIfNull: false)
  final String? phone;

  @JsonKey(name: r'role', required: false, includeIfNull: false)
  final AuthResponseRoleEnum? role;

  @JsonKey(name: r'dealerId', required: false, includeIfNull: false)
  final int? dealerId;

  @JsonKey(name: r'isSuperAdmin', required: false, includeIfNull: false)
  final bool? isSuperAdmin;

  @JsonKey(name: r'permissions', required: false, includeIfNull: false)
  final List<String>? permissions;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AuthResponse &&
          other.token == token &&
          other.userId == userId &&
          other.email == email &&
          other.firstName == firstName &&
          other.lastName == lastName &&
          other.phone == phone &&
          other.role == role &&
          other.dealerId == dealerId &&
          other.isSuperAdmin == isSuperAdmin &&
          other.permissions == permissions;

  @override
  int get hashCode =>
      token.hashCode +
      userId.hashCode +
      email.hashCode +
      firstName.hashCode +
      lastName.hashCode +
      phone.hashCode +
      role.hashCode +
      dealerId.hashCode +
      isSuperAdmin.hashCode +
      permissions.hashCode;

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
