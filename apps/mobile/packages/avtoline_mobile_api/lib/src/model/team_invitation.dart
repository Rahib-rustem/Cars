//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'team_invitation.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class TeamInvitation {
  /// Returns a new [TeamInvitation] instance.
  TeamInvitation({
    this.createdAt,

    this.expiresAt,

    this.id,

    this.phone,

    this.role,

    this.smsSent,
  });

  @JsonKey(name: r'createdAt', required: false, includeIfNull: false)
  final DateTime? createdAt;

  @JsonKey(name: r'expiresAt', required: false, includeIfNull: false)
  final DateTime? expiresAt;

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final int? id;

  @JsonKey(name: r'phone', required: false, includeIfNull: false)
  final String? phone;

  @JsonKey(name: r'role', required: false, includeIfNull: false)
  final TeamInvitationRoleEnum? role;

  @JsonKey(name: r'smsSent', required: false, includeIfNull: false)
  final bool? smsSent;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is TeamInvitation &&
          other.createdAt == createdAt &&
          other.expiresAt == expiresAt &&
          other.id == id &&
          other.phone == phone &&
          other.role == role &&
          other.smsSent == smsSent;

  @override
  int get hashCode =>
      createdAt.hashCode +
      expiresAt.hashCode +
      id.hashCode +
      phone.hashCode +
      role.hashCode +
      smsSent.hashCode;

  factory TeamInvitation.fromJson(Map<String, dynamic> json) =>
      _$TeamInvitationFromJson(json);

  Map<String, dynamic> toJson() => _$TeamInvitationToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum TeamInvitationRoleEnum {
  @JsonValue(r'OWNER')
  OWNER(r'OWNER'),
  @JsonValue(r'MANAGER')
  MANAGER(r'MANAGER'),
  @JsonValue(r'STAFF')
  STAFF(r'STAFF');

  const TeamInvitationRoleEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
