import 'package:test/test.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

/// tests for MobileTeamApi
void main() {
  final instance = AvtolineMobileApi().getMobileTeamApi();

  group(MobileTeamApi, () {
    //Future<MyTeamInvitation> acceptInvitation(int id) async
    test('test acceptInvitation', () async {
      // TODO
    });

    //Future cancelInvitation(int id) async
    test('test cancelInvitation', () async {
      // TODO
    });

    //Future<TeamMember> changeMemberRole(int userId, TeamRoleChangeRequest teamRoleChangeRequest) async
    test('test changeMemberRole', () async {
      // TODO
    });

    //Future declineInvitation(int id) async
    test('test declineInvitation', () async {
      // TODO
    });

    //Future<TeamInvitation> invite(TeamInviteRequest teamInviteRequest) async
    test('test invite', () async {
      // TODO
    });

    //Future<List<MyTeamInvitation>> myInvitations() async
    test('test myInvitations', () async {
      // TODO
    });

    //Future removeMember(int userId) async
    test('test removeMember', () async {
      // TODO
    });

    //Future<TeamInvitation> resendInvitation(int id) async
    test('test resendInvitation', () async {
      // TODO
    });

    //Future<DealerTeam> team() async
    test('test team', () async {
      // TODO
    });
  });
}
