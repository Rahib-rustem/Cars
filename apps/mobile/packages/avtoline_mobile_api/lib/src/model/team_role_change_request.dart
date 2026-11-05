//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'team_role_change_request.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class TeamRoleChangeRequest {
  /// Returns a new [TeamRoleChangeRequest] instance.
  TeamRoleChangeRequest({required this.role});

  @JsonKey(name: r'role', required: true, includeIfNull: false)
  final TeamRoleChangeRequestRoleEnum role;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is TeamRoleChangeRequest && other.role == role;

  @override
  int get hashCode => role.hashCode;

  factory TeamRoleChangeRequest.fromJson(Map<String, dynamic> json) =>
      _$TeamRoleChangeRequestFromJson(json);

  Map<String, dynamic> toJson() => _$TeamRoleChangeRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum TeamRoleChangeRequestRoleEnum {
  @JsonValue(r'OWNER')
  OWNER(r'OWNER'),
  @JsonValue(r'MANAGER')
  MANAGER(r'MANAGER'),
  @JsonValue(r'STAFF')
  STAFF(r'STAFF');

  const TeamRoleChangeRequestRoleEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
