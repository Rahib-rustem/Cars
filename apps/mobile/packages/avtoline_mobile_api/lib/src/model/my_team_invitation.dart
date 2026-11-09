//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'my_team_invitation.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MyTeamInvitation {
  /// Returns a new [MyTeamInvitation] instance.
  MyTeamInvitation({
    this.dealerId,

    this.expiresAt,

    this.id,

    this.role,

    this.salonName,
  });

  @JsonKey(name: r'dealerId', required: false, includeIfNull: false)
  final int? dealerId;

  @JsonKey(name: r'expiresAt', required: false, includeIfNull: false)
  final DateTime? expiresAt;

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final int? id;

  @JsonKey(name: r'role', required: false, includeIfNull: false)
  final MyTeamInvitationRoleEnum? role;

  @JsonKey(name: r'salonName', required: false, includeIfNull: false)
  final String? salonName;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MyTeamInvitation &&
          other.dealerId == dealerId &&
          other.expiresAt == expiresAt &&
          other.id == id &&
          other.role == role &&
          other.salonName == salonName;

  @override
  int get hashCode =>
      dealerId.hashCode +
      expiresAt.hashCode +
      id.hashCode +
      role.hashCode +
      salonName.hashCode;

  factory MyTeamInvitation.fromJson(Map<String, dynamic> json) =>
      _$MyTeamInvitationFromJson(json);

  Map<String, dynamic> toJson() => _$MyTeamInvitationToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum MyTeamInvitationRoleEnum {
  @JsonValue(r'OWNER')
  OWNER(r'OWNER'),
  @JsonValue(r'MANAGER')
  MANAGER(r'MANAGER'),
  @JsonValue(r'STAFF')
  STAFF(r'STAFF');

  const MyTeamInvitationRoleEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
