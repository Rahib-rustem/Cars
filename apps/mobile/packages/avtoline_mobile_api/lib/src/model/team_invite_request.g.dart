// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'team_invite_request.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$TeamInviteRequestCWProxy {
  TeamInviteRequest phone(String phone);

  TeamInviteRequest role(TeamInviteRequestRoleEnum role);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `TeamInviteRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// TeamInviteRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  TeamInviteRequest call({String phone, TeamInviteRequestRoleEnum role});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfTeamInviteRequest.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfTeamInviteRequest.copyWith.fieldName(...)`
class _$TeamInviteRequestCWProxyImpl implements _$TeamInviteRequestCWProxy {
  const _$TeamInviteRequestCWProxyImpl(this._value);

  final TeamInviteRequest _value;

  @override
  TeamInviteRequest phone(String phone) => this(phone: phone);

  @override
  TeamInviteRequest role(TeamInviteRequestRoleEnum role) => this(role: role);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `TeamInviteRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// TeamInviteRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  TeamInviteRequest call({
    Object? phone = const $CopyWithPlaceholder(),
    Object? role = const $CopyWithPlaceholder(),
  }) {
    return TeamInviteRequest(
      phone: phone == const $CopyWithPlaceholder()
          ? _value.phone
          // ignore: cast_nullable_to_non_nullable
          : phone as String,
      role: role == const $CopyWithPlaceholder()
          ? _value.role
          // ignore: cast_nullable_to_non_nullable
          : role as TeamInviteRequestRoleEnum,
    );
  }
}

extension $TeamInviteRequestCopyWith on TeamInviteRequest {
  /// Returns a callable class that can be used as follows: `instanceOfTeamInviteRequest.copyWith(...)` or like so:`instanceOfTeamInviteRequest.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$TeamInviteRequestCWProxy get copyWith =>
      _$TeamInviteRequestCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

TeamInviteRequest _$TeamInviteRequestFromJson(Map<String, dynamic> json) =>
    $checkedCreate('TeamInviteRequest', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['phone', 'role']);
      final val = TeamInviteRequest(
        phone: $checkedConvert('phone', (v) => v as String),
        role: $checkedConvert(
          'role',
          (v) => $enumDecode(_$TeamInviteRequestRoleEnumEnumMap, v),
        ),
      );
      return val;
    });

Map<String, dynamic> _$TeamInviteRequestToJson(TeamInviteRequest instance) =>
    <String, dynamic>{
      'phone': instance.phone,
      'role': _$TeamInviteRequestRoleEnumEnumMap[instance.role]!,
    };

const _$TeamInviteRequestRoleEnumEnumMap = {
  TeamInviteRequestRoleEnum.OWNER: 'OWNER',
  TeamInviteRequestRoleEnum.MANAGER: 'MANAGER',
  TeamInviteRequestRoleEnum.STAFF: 'STAFF',
};
