// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'my_team_invitation.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$MyTeamInvitationCWProxy {
  MyTeamInvitation dealerId(int? dealerId);

  MyTeamInvitation expiresAt(DateTime? expiresAt);

  MyTeamInvitation id(int? id);

  MyTeamInvitation role(MyTeamInvitationRoleEnum? role);

  MyTeamInvitation salonName(String? salonName);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MyTeamInvitation(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MyTeamInvitation(...).copyWith(id: 12, name: "My name")
  /// ````
  MyTeamInvitation call({
    int? dealerId,
    DateTime? expiresAt,
    int? id,
    MyTeamInvitationRoleEnum? role,
    String? salonName,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfMyTeamInvitation.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfMyTeamInvitation.copyWith.fieldName(...)`
class _$MyTeamInvitationCWProxyImpl implements _$MyTeamInvitationCWProxy {
  const _$MyTeamInvitationCWProxyImpl(this._value);

  final MyTeamInvitation _value;

  @override
  MyTeamInvitation dealerId(int? dealerId) => this(dealerId: dealerId);

  @override
  MyTeamInvitation expiresAt(DateTime? expiresAt) => this(expiresAt: expiresAt);

  @override
  MyTeamInvitation id(int? id) => this(id: id);

  @override
  MyTeamInvitation role(MyTeamInvitationRoleEnum? role) => this(role: role);

  @override
  MyTeamInvitation salonName(String? salonName) => this(salonName: salonName);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `MyTeamInvitation(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// MyTeamInvitation(...).copyWith(id: 12, name: "My name")
  /// ````
  MyTeamInvitation call({
    Object? dealerId = const $CopyWithPlaceholder(),
    Object? expiresAt = const $CopyWithPlaceholder(),
    Object? id = const $CopyWithPlaceholder(),
    Object? role = const $CopyWithPlaceholder(),
    Object? salonName = const $CopyWithPlaceholder(),
  }) {
    return MyTeamInvitation(
      dealerId: dealerId == const $CopyWithPlaceholder()
          ? _value.dealerId
          // ignore: cast_nullable_to_non_nullable
          : dealerId as int?,
      expiresAt: expiresAt == const $CopyWithPlaceholder()
          ? _value.expiresAt
          // ignore: cast_nullable_to_non_nullable
          : expiresAt as DateTime?,
      id: id == const $CopyWithPlaceholder()
          ? _value.id
          // ignore: cast_nullable_to_non_nullable
          : id as int?,
      role: role == const $CopyWithPlaceholder()
          ? _value.role
          // ignore: cast_nullable_to_non_nullable
          : role as MyTeamInvitationRoleEnum?,
      salonName: salonName == const $CopyWithPlaceholder()
          ? _value.salonName
          // ignore: cast_nullable_to_non_nullable
          : salonName as String?,
    );
  }
}

extension $MyTeamInvitationCopyWith on MyTeamInvitation {
  /// Returns a callable class that can be used as follows: `instanceOfMyTeamInvitation.copyWith(...)` or like so:`instanceOfMyTeamInvitation.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$MyTeamInvitationCWProxy get copyWith => _$MyTeamInvitationCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MyTeamInvitation _$MyTeamInvitationFromJson(Map<String, dynamic> json) =>
    $checkedCreate('MyTeamInvitation', json, ($checkedConvert) {
      final val = MyTeamInvitation(
        dealerId: $checkedConvert('dealerId', (v) => (v as num?)?.toInt()),
        expiresAt: $checkedConvert(
          'expiresAt',
          (v) => v == null ? null : DateTime.parse(v as String),
        ),
        id: $checkedConvert('id', (v) => (v as num?)?.toInt()),
        role: $checkedConvert(
          'role',
          (v) => $enumDecodeNullable(_$MyTeamInvitationRoleEnumEnumMap, v),
        ),
        salonName: $checkedConvert('salonName', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$MyTeamInvitationToJson(MyTeamInvitation instance) =>
    <String, dynamic>{
      'dealerId': ?instance.dealerId,
      'expiresAt': ?instance.expiresAt?.toIso8601String(),
      'id': ?instance.id,
      'role': ?_$MyTeamInvitationRoleEnumEnumMap[instance.role],
      'salonName': ?instance.salonName,
    };

const _$MyTeamInvitationRoleEnumEnumMap = {
  MyTeamInvitationRoleEnum.OWNER: 'OWNER',
  MyTeamInvitationRoleEnum.MANAGER: 'MANAGER',
  MyTeamInvitationRoleEnum.STAFF: 'STAFF',
};
