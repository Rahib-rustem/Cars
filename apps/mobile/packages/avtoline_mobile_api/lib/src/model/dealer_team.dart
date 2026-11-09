//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:avtoline_mobile_api/src/model/team_member.dart';
import 'package:avtoline_mobile_api/src/model/team_invitation.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'dealer_team.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DealerTeam {
  /// Returns a new [DealerTeam] instance.
  DealerTeam({this.invitations, this.maxMembers, this.members, this.myRole});

  @JsonKey(name: r'invitations', required: false, includeIfNull: false)
  final List<TeamInvitation>? invitations;

  @JsonKey(name: r'maxMembers', required: false, includeIfNull: false)
  final int? maxMembers;

  @JsonKey(name: r'members', required: false, includeIfNull: false)
  final List<TeamMember>? members;

  @JsonKey(name: r'myRole', required: false, includeIfNull: false)
  final DealerTeamMyRoleEnum? myRole;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DealerTeam &&
          other.invitations == invitations &&
          other.maxMembers == maxMembers &&
          other.members == members &&
          other.myRole == myRole;

  @override
  int get hashCode =>
      invitations.hashCode +
      maxMembers.hashCode +
      members.hashCode +
      myRole.hashCode;

  factory DealerTeam.fromJson(Map<String, dynamic> json) =>
      _$DealerTeamFromJson(json);

  Map<String, dynamic> toJson() => _$DealerTeamToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum DealerTeamMyRoleEnum {
  @JsonValue(r'OWNER')
  OWNER(r'OWNER'),
  @JsonValue(r'MANAGER')
  MANAGER(r'MANAGER'),
  @JsonValue(r'STAFF')
  STAFF(r'STAFF');

  const DealerTeamMyRoleEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
