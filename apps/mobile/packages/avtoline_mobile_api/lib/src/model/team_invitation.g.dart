// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'team_invitation.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$TeamInvitationCWProxy {
  TeamInvitation createdAt(DateTime? createdAt);

  TeamInvitation expiresAt(DateTime? expiresAt);

  TeamInvitation id(int? id);

  TeamInvitation phone(String? phone);

  TeamInvitation role(TeamInvitationRoleEnum? role);

  TeamInvitation smsSent(bool? smsSent);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `TeamInvitation(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// TeamInvitation(...).copyWith(id: 12, name: "My name")
  /// ````
  TeamInvitation call({
    DateTime? createdAt,
    DateTime? expiresAt,
    int? id,
    String? phone,
    TeamInvitationRoleEnum? role,
    bool? smsSent,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfTeamInvitation.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfTeamInvitation.copyWith.fieldName(...)`
class _$TeamInvitationCWProxyImpl implements _$TeamInvitationCWProxy {
  const _$TeamInvitationCWProxyImpl(this._value);

  final TeamInvitation _value;

  @override
  TeamInvitation createdAt(DateTime? createdAt) => this(createdAt: createdAt);

  @override
  TeamInvitation expiresAt(DateTime? expiresAt) => this(expiresAt: expiresAt);

  @override
  TeamInvitation id(int? id) => this(id: id);

  @override
  TeamInvitation phone(String? phone) => this(phone: phone);

  @override
  TeamInvitation role(TeamInvitationRoleEnum? role) => this(role: role);

  @override
  TeamInvitation smsSent(bool? smsSent) => this(smsSent: smsSent);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `TeamInvitation(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// TeamInvitation(...).copyWith(id: 12, name: "My name")
  /// ````
  TeamInvitation call({
    Object? createdAt = const $CopyWithPlaceholder(),
    Object? expiresAt = const $CopyWithPlaceholder(),
    Object? id = const $CopyWithPlaceholder(),
    Object? phone = const $CopyWithPlaceholder(),
    Object? role = const $CopyWithPlaceholder(),
    Object? smsSent = const $CopyWithPlaceholder(),
  }) {
    return TeamInvitation(
      createdAt: createdAt == const $CopyWithPlaceholder()
          ? _value.createdAt
          // ignore: cast_nullable_to_non_nullable
          : createdAt as DateTime?,
      expiresAt: expiresAt == const $CopyWithPlaceholder()
          ? _value.expiresAt
          // ignore: cast_nullable_to_non_nullable
          : expiresAt as DateTime?,
      id: id == const $CopyWithPlaceholder()
          ? _value.id
          // ignore: cast_nullable_to_non_nullable
          : id as int?,
      phone: phone == const $CopyWithPlaceholder()
          ? _value.phone
          // ignore: cast_nullable_to_non_nullable
          : phone as String?,
      role: role == const $CopyWithPlaceholder()
          ? _value.role
          // ignore: cast_nullable_to_non_nullable
          : role as TeamInvitationRoleEnum?,
      smsSent: smsSent == const $CopyWithPlaceholder()
          ? _value.smsSent
          // ignore: cast_nullable_to_non_nullable
          : smsSent as bool?,
    );
  }
}

extension $TeamInvitationCopyWith on TeamInvitation {
  /// Returns a callable class that can be used as follows: `instanceOfTeamInvitation.copyWith(...)` or like so:`instanceOfTeamInvitation.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$TeamInvitationCWProxy get copyWith => _$TeamInvitationCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

TeamInvitation _$TeamInvitationFromJson(Map<String, dynamic> json) =>
    $checkedCreate('TeamInvitation', json, ($checkedConvert) {
      final val = TeamInvitation(
        createdAt: $checkedConvert(
          'createdAt',
          (v) => v == null ? null : DateTime.parse(v as String),
        ),
        expiresAt: $checkedConvert(
          'expiresAt',
          (v) => v == null ? null : DateTime.parse(v as String),
        ),
        id: $checkedConvert('id', (v) => (v as num?)?.toInt()),
        phone: $checkedConvert('phone', (v) => v as String?),
        role: $checkedConvert(
          'role',
          (v) => $enumDecodeNullable(_$TeamInvitationRoleEnumEnumMap, v),
        ),
        smsSent: $checkedConvert('smsSent', (v) => v as bool?),
      );
      return val;
    });

Map<String, dynamic> _$TeamInvitationToJson(TeamInvitation instance) =>
    <String, dynamic>{
      'createdAt': ?instance.createdAt?.toIso8601String(),
      'expiresAt': ?instance.expiresAt?.toIso8601String(),
      'id': ?instance.id,
      'phone': ?instance.phone,
      'role': ?_$TeamInvitationRoleEnumEnumMap[instance.role],
      'smsSent': ?instance.smsSent,
    };

const _$TeamInvitationRoleEnumEnumMap = {
  TeamInvitationRoleEnum.OWNER: 'OWNER',
  TeamInvitationRoleEnum.MANAGER: 'MANAGER',
  TeamInvitationRoleEnum.STAFF: 'STAFF',
};
