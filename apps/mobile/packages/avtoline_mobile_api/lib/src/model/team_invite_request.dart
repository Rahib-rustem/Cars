//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'team_invite_request.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class TeamInviteRequest {
  /// Returns a new [TeamInviteRequest] instance.
  TeamInviteRequest({required this.phone, required this.role});

  @JsonKey(name: r'phone', required: true, includeIfNull: false)
  final String phone;

  @JsonKey(name: r'role', required: true, includeIfNull: false)
  final TeamInviteRequestRoleEnum role;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is TeamInviteRequest && other.phone == phone && other.role == role;

  @override
  int get hashCode => phone.hashCode + role.hashCode;

  factory TeamInviteRequest.fromJson(Map<String, dynamic> json) =>
      _$TeamInviteRequestFromJson(json);

  Map<String, dynamic> toJson() => _$TeamInviteRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum TeamInviteRequestRoleEnum {
  @JsonValue(r'OWNER')
  OWNER(r'OWNER'),
  @JsonValue(r'MANAGER')
  MANAGER(r'MANAGER'),
  @JsonValue(r'STAFF')
  STAFF(r'STAFF');

  const TeamInviteRequestRoleEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
