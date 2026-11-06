// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'team_member.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$TeamMemberCWProxy {
  TeamMember joinedAt(DateTime? joinedAt);

  TeamMember name(String? name);

  TeamMember phone(String? phone);

  TeamMember role(TeamMemberRoleEnum? role);

  TeamMember userId(int? userId);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `TeamMember(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// TeamMember(...).copyWith(id: 12, name: "My name")
  /// ````
  TeamMember call({
    DateTime? joinedAt,
    String? name,
    String? phone,
    TeamMemberRoleEnum? role,
    int? userId,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfTeamMember.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfTeamMember.copyWith.fieldName(...)`
class _$TeamMemberCWProxyImpl implements _$TeamMemberCWProxy {
  const _$TeamMemberCWProxyImpl(this._value);

  final TeamMember _value;

  @override
  TeamMember joinedAt(DateTime? joinedAt) => this(joinedAt: joinedAt);

  @override
  TeamMember name(String? name) => this(name: name);

  @override
  TeamMember phone(String? phone) => this(phone: phone);

  @override
  TeamMember role(TeamMemberRoleEnum? role) => this(role: role);

  @override
  TeamMember userId(int? userId) => this(userId: userId);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `TeamMember(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// TeamMember(...).copyWith(id: 12, name: "My name")
  /// ````
  TeamMember call({
    Object? joinedAt = const $CopyWithPlaceholder(),
    Object? name = const $CopyWithPlaceholder(),
    Object? phone = const $CopyWithPlaceholder(),
    Object? role = const $CopyWithPlaceholder(),
    Object? userId = const $CopyWithPlaceholder(),
  }) {
    return TeamMember(
      joinedAt: joinedAt == const $CopyWithPlaceholder()
          ? _value.joinedAt
          // ignore: cast_nullable_to_non_nullable
          : joinedAt as DateTime?,
      name: name == const $CopyWithPlaceholder()
          ? _value.name
          // ignore: cast_nullable_to_non_nullable
          : name as String?,
      phone: phone == const $CopyWithPlaceholder()
          ? _value.phone
          // ignore: cast_nullable_to_non_nullable
          : phone as String?,
      role: role == const $CopyWithPlaceholder()
          ? _value.role
          // ignore: cast_nullable_to_non_nullable
          : role as TeamMemberRoleEnum?,
      userId: userId == const $CopyWithPlaceholder()
          ? _value.userId
          // ignore: cast_nullable_to_non_nullable
          : userId as int?,
    );
  }
}

extension $TeamMemberCopyWith on TeamMember {
  /// Returns a callable class that can be used as follows: `instanceOfTeamMember.copyWith(...)` or like so:`instanceOfTeamMember.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$TeamMemberCWProxy get copyWith => _$TeamMemberCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

TeamMember _$TeamMemberFromJson(Map<String, dynamic> json) =>
    $checkedCreate('TeamMember', json, ($checkedConvert) {
      final val = TeamMember(
        joinedAt: $checkedConvert(
          'joinedAt',
          (v) => v == null ? null : DateTime.parse(v as String),
        ),
        name: $checkedConvert('name', (v) => v as String?),
        phone: $checkedConvert('phone', (v) => v as String?),
        role: $checkedConvert(
          'role',
          (v) => $enumDecodeNullable(_$TeamMemberRoleEnumEnumMap, v),
        ),
        userId: $checkedConvert('userId', (v) => (v as num?)?.toInt()),
      );
      return val;
    });

Map<String, dynamic> _$TeamMemberToJson(TeamMember instance) =>
    <String, dynamic>{
      'joinedAt': ?instance.joinedAt?.toIso8601String(),
      'name': ?instance.name,
      'phone': ?instance.phone,
      'role': ?_$TeamMemberRoleEnumEnumMap[instance.role],
      'userId': ?instance.userId,
    };

const _$TeamMemberRoleEnumEnumMap = {
  TeamMemberRoleEnum.OWNER: 'OWNER',
  TeamMemberRoleEnum.MANAGER: 'MANAGER',
  TeamMemberRoleEnum.STAFF: 'STAFF',
};
