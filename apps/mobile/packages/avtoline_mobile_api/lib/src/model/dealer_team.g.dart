// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'dealer_team.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$DealerTeamCWProxy {
  DealerTeam invitations(List<TeamInvitation>? invitations);

  DealerTeam maxMembers(int? maxMembers);

  DealerTeam members(List<TeamMember>? members);

  DealerTeam myRole(DealerTeamMyRoleEnum? myRole);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `DealerTeam(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// DealerTeam(...).copyWith(id: 12, name: "My name")
  /// ````
  DealerTeam call({
    List<TeamInvitation>? invitations,
    int? maxMembers,
    List<TeamMember>? members,
    DealerTeamMyRoleEnum? myRole,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfDealerTeam.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfDealerTeam.copyWith.fieldName(...)`
class _$DealerTeamCWProxyImpl implements _$DealerTeamCWProxy {
  const _$DealerTeamCWProxyImpl(this._value);

  final DealerTeam _value;

  @override
  DealerTeam invitations(List<TeamInvitation>? invitations) =>
      this(invitations: invitations);

  @override
  DealerTeam maxMembers(int? maxMembers) => this(maxMembers: maxMembers);

  @override
  DealerTeam members(List<TeamMember>? members) => this(members: members);

  @override
  DealerTeam myRole(DealerTeamMyRoleEnum? myRole) => this(myRole: myRole);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `DealerTeam(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// DealerTeam(...).copyWith(id: 12, name: "My name")
  /// ````
  DealerTeam call({
    Object? invitations = const $CopyWithPlaceholder(),
    Object? maxMembers = const $CopyWithPlaceholder(),
    Object? members = const $CopyWithPlaceholder(),
    Object? myRole = const $CopyWithPlaceholder(),
  }) {
    return DealerTeam(
      invitations: invitations == const $CopyWithPlaceholder()
          ? _value.invitations
          // ignore: cast_nullable_to_non_nullable
          : invitations as List<TeamInvitation>?,
      maxMembers: maxMembers == const $CopyWithPlaceholder()
          ? _value.maxMembers
          // ignore: cast_nullable_to_non_nullable
          : maxMembers as int?,
      members: members == const $CopyWithPlaceholder()
          ? _value.members
          // ignore: cast_nullable_to_non_nullable
          : members as List<TeamMember>?,
      myRole: myRole == const $CopyWithPlaceholder()
          ? _value.myRole
          // ignore: cast_nullable_to_non_nullable
          : myRole as DealerTeamMyRoleEnum?,
    );
  }
}

extension $DealerTeamCopyWith on DealerTeam {
  /// Returns a callable class that can be used as follows: `instanceOfDealerTeam.copyWith(...)` or like so:`instanceOfDealerTeam.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$DealerTeamCWProxy get copyWith => _$DealerTeamCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DealerTeam _$DealerTeamFromJson(Map<String, dynamic> json) =>
    $checkedCreate('DealerTeam', json, ($checkedConvert) {
      final val = DealerTeam(
        invitations: $checkedConvert(
          'invitations',
          (v) => (v as List<dynamic>?)
              ?.map((e) => TeamInvitation.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
        maxMembers: $checkedConvert('maxMembers', (v) => (v as num?)?.toInt()),
        members: $checkedConvert(
          'members',
          (v) => (v as List<dynamic>?)
              ?.map((e) => TeamMember.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
        myRole: $checkedConvert(
          'myRole',
          (v) => $enumDecodeNullable(_$DealerTeamMyRoleEnumEnumMap, v),
        ),
      );
      return val;
    });

Map<String, dynamic> _$DealerTeamToJson(DealerTeam instance) =>
    <String, dynamic>{
      'invitations': ?instance.invitations?.map((e) => e.toJson()).toList(),
      'maxMembers': ?instance.maxMembers,
      'members': ?instance.members?.map((e) => e.toJson()).toList(),
      'myRole': ?_$DealerTeamMyRoleEnumEnumMap[instance.myRole],
    };

const _$DealerTeamMyRoleEnumEnumMap = {
  DealerTeamMyRoleEnum.OWNER: 'OWNER',
  DealerTeamMyRoleEnum.MANAGER: 'MANAGER',
  DealerTeamMyRoleEnum.STAFF: 'STAFF',
};
