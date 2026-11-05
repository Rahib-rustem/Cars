/// A person's role in a salon (backend `DealerTeamRole`).
enum TeamRole {
  owner('OWNER'),
  manager('MANAGER'),
  staff('STAFF');

  const TeamRole(this.code);

  final String code;

  static TeamRole? fromCode(String? code) {
    for (final r in values) {
      if (r.code == code) return r;
    }
    return null;
  }

  /// Delete, bulk tools, templates, salon profile, invite STAFF.
  bool get canManage => this == owner || this == manager;
}

final class TeamMember {
  const TeamMember({required this.userId, required this.name, required this.phone, required this.role, this.joinedAt});

  final int userId;
  final String name;
  final String phone;
  final TeamRole role;
  final DateTime? joinedAt;
}

final class TeamInvite {
  const TeamInvite({required this.id, required this.phone, required this.role, required this.smsSent, this.expiresAt});

  final int id;
  final String phone;
  final TeamRole role;
  final bool smsSent;
  final DateTime? expiresAt;
}

final class Team {
  const Team({required this.myRole, required this.maxMembers, required this.members, required this.invitations});

  final TeamRole myRole;
  final int maxMembers;
  final List<TeamMember> members;
  final List<TeamInvite> invitations;

  /// Members besides the owner plus open invitations — what counts against [maxMembers].
  int get taken => members.length - 1 + invitations.length;
}

/// An invitation waiting for the signed-in user.
final class MyTeamInvite {
  const MyTeamInvite({required this.id, required this.salonName, required this.role, this.expiresAt});

  final int id;
  final String salonName;
  final TeamRole role;
  final DateTime? expiresAt;
}
