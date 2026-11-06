// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'team_role_change_request.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$TeamRoleChangeRequestCWProxy {
  TeamRoleChangeRequest role(TeamRoleChangeRequestRoleEnum role);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `TeamRoleChangeRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// TeamRoleChangeRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  TeamRoleChangeRequest call({TeamRoleChangeRequestRoleEnum role});
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfTeamRoleChangeRequest.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfTeamRoleChangeRequest.copyWith.fieldName(...)`
class _$TeamRoleChangeRequestCWProxyImpl
    implements _$TeamRoleChangeRequestCWProxy {
  const _$TeamRoleChangeRequestCWProxyImpl(this._value);

  final TeamRoleChangeRequest _value;

  @override
  TeamRoleChangeRequest role(TeamRoleChangeRequestRoleEnum role) =>
      this(role: role);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `TeamRoleChangeRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// TeamRoleChangeRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  TeamRoleChangeRequest call({Object? role = const $CopyWithPlaceholder()}) {
    return TeamRoleChangeRequest(
      role: role == const $CopyWithPlaceholder()
          ? _value.role
          // ignore: cast_nullable_to_non_nullable
          : role as TeamRoleChangeRequestRoleEnum,
    );
  }
}

extension $TeamRoleChangeRequestCopyWith on TeamRoleChangeRequest {
  /// Returns a callable class that can be used as follows: `instanceOfTeamRoleChangeRequest.copyWith(...)` or like so:`instanceOfTeamRoleChangeRequest.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$TeamRoleChangeRequestCWProxy get copyWith =>
      _$TeamRoleChangeRequestCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

TeamRoleChangeRequest _$TeamRoleChangeRequestFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('TeamRoleChangeRequest', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['role']);
  final val = TeamRoleChangeRequest(
    role: $checkedConvert(
      'role',
      (v) => $enumDecode(_$TeamRoleChangeRequestRoleEnumEnumMap, v),
    ),
  );
  return val;
});

Map<String, dynamic> _$TeamRoleChangeRequestToJson(
  TeamRoleChangeRequest instance,
) => <String, dynamic>{
  'role': _$TeamRoleChangeRequestRoleEnumEnumMap[instance.role]!,
};

const _$TeamRoleChangeRequestRoleEnumEnumMap = {
  TeamRoleChangeRequestRoleEnum.OWNER: 'OWNER',
  TeamRoleChangeRequestRoleEnum.MANAGER: 'MANAGER',
  TeamRoleChangeRequestRoleEnum.STAFF: 'STAFF',
};
