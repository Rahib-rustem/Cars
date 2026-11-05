//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'team_member.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class TeamMember {
  /// Returns a new [TeamMember] instance.
  TeamMember({this.joinedAt, this.name, this.phone, this.role, this.userId});

  @JsonKey(name: r'joinedAt', required: false, includeIfNull: false)
  final DateTime? joinedAt;

  @JsonKey(name: r'name', required: false, includeIfNull: false)
  final String? name;

  @JsonKey(name: r'phone', required: false, includeIfNull: false)
  final String? phone;

  @JsonKey(name: r'role', required: false, includeIfNull: false)
  final TeamMemberRoleEnum? role;

  @JsonKey(name: r'userId', required: false, includeIfNull: false)
  final int? userId;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is TeamMember &&
          other.joinedAt == joinedAt &&
          other.name == name &&
          other.phone == phone &&
          other.role == role &&
          other.userId == userId;

  @override
  int get hashCode =>
      joinedAt.hashCode +
      name.hashCode +
      phone.hashCode +
      role.hashCode +
      userId.hashCode;

  factory TeamMember.fromJson(Map<String, dynamic> json) =>
      _$TeamMemberFromJson(json);

  Map<String, dynamic> toJson() => _$TeamMemberToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum TeamMemberRoleEnum {
  @JsonValue(r'OWNER')
  OWNER(r'OWNER'),
  @JsonValue(r'MANAGER')
  MANAGER(r'MANAGER'),
  @JsonValue(r'STAFF')
  STAFF(r'STAFF');

  const TeamMemberRoleEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
