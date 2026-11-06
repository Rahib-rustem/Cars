import 'package:avtoline_mobile_api/avtoline_mobile_api.dart' as api;

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/team/domain/team_models.dart';
import 'package:avtoline_mobile/src/features/team/domain/team_repository.dart';

final class TeamRepositoryImpl implements TeamRepository {
  const TeamRepositoryImpl(this._api, this._failureMapper);

  final api.MobileTeamApi _api;
  final FailureMapper _failureMapper;

  @override
  Future<Result<Team>> team() => _guard(() async {
    final t = (await _api.team()).data;
    if (t == null) throw const FormatException('Team response is empty');
    return Team(
      myRole: TeamRole.fromCode(t.myRole?.value) ?? TeamRole.staff,
      maxMembers: t.maxMembers ?? 10,
      members: [
        for (final m in t.members ?? const <api.TeamMember>[])
          TeamMember(
            userId: m.userId ?? 0,
            name: m.name ?? '',
            phone: m.phone ?? '',
            role: TeamRole.fromCode(m.role?.value) ?? TeamRole.staff,
            joinedAt: m.joinedAt,
          ),
      ],
      invitations: [for (final i in t.invitations ?? const <api.TeamInvitation>[]) _invite(i)],
    );
  });

  @override
  Future<Result<TeamInvite>> invite(String phone, TeamRole role) => _guard(() async {
    final data = (await _api.invite(
      teamInviteRequest: api.TeamInviteRequest(
        phone: phone,
        role: api.TeamInviteRequestRoleEnum.values.firstWhere((e) => e.value == role.code),
      ),
    ))
        .data;
    if (data == null) throw const FormatException('Invitation response is empty');
    return _invite(data);
  });

  @override
  Future<Result<void>> resend(int invitationId) => _guard<void>(() async {
    await _api.resendInvitation(id: invitationId);
  });

  @override
  Future<Result<void>> cancel(int invitationId) => _guard<void>(() async {
    await _api.cancelInvitation(id: invitationId);
  });

  @override
  Future<Result<void>> changeRole(int userId, TeamRole role) => _guard<void>(() async {
    await _api.changeMemberRole(
      userId: userId,
      teamRoleChangeRequest: api.TeamRoleChangeRequest(
        role: api.TeamRoleChangeRequestRoleEnum.values.firstWhere((e) => e.value == role.code),
      ),
    );
  });

  @override
  Future<Result<void>> remove(int userId) => _guard<void>(() async {
    await _api.removeMember(userId: userId);
  });

  @override
  Future<Result<List<MyTeamInvite>>> myInvitations() => _guard(() async {
    final data = (await _api.myInvitations()).data ?? const <api.MyTeamInvitation>[];
    return [
      for (final i in data)
        MyTeamInvite(
          id: i.id ?? 0,
          salonName: i.salonName ?? '',
          role: TeamRole.fromCode(i.role?.value) ?? TeamRole.staff,
          expiresAt: i.expiresAt,
        ),
    ];
  });

  @override
  Future<Result<void>> accept(int invitationId) => _guard<void>(() async {
    await _api.acceptInvitation(id: invitationId);
  });

  @override
  Future<Result<void>> decline(int invitationId) => _guard<void>(() async {
    await _api.declineInvitation(id: invitationId);
  });

  static TeamInvite _invite(api.TeamInvitation i) => TeamInvite(
    id: i.id ?? 0,
    phone: i.phone ?? '',
    role: TeamRole.fromCode(i.role?.value) ?? TeamRole.staff,
    smsSent: i.smsSent ?? false,
    expiresAt: i.expiresAt,
  );

  Future<Result<T>> _guard<T>(Future<T> Function() operation) async {
    try {
      return Success(await operation());
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }
}
