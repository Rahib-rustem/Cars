import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/team/domain/team_models.dart';

/// Dealer team — same endpoints and rules as web's `/dashboard/team` and `/devet`.
abstract interface class TeamRepository {
  Future<Result<Team>> team();
  Future<Result<TeamInvite>> invite(String phone, TeamRole role);
  Future<Result<void>> resend(int invitationId);
  Future<Result<void>> cancel(int invitationId);
  Future<Result<void>> changeRole(int userId, TeamRole role);

  /// Removes a member; with one's own id, leaves the team.
  Future<Result<void>> remove(int userId);
  Future<Result<List<MyTeamInvite>>> myInvitations();
  Future<Result<void>> accept(int invitationId);
  Future<Result<void>> decline(int invitationId);
}
