import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/team/domain/team_models.dart';
import 'package:avtoline_mobile/src/features/team/presentation/team_providers.dart';
import 'package:avtoline_mobile/src/features/team/presentation/team_role_label.dart';

/// A salon's team — web's `/dashboard/team`. What is offered depends on my role.
class TeamScreen extends ConsumerStatefulWidget {
  const TeamScreen({super.key});

  @override
  ConsumerState<TeamScreen> createState() => _TeamScreenState();
}

class _TeamScreenState extends ConsumerState<TeamScreen> {
  Team? _team;
  String? _error;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final result = await ref.read(teamRepositoryProvider).team();
    if (!mounted) return;
    setState(() {
      switch (result) {
        case Success(value: final t):
          _team = t;
          _error = null;
        case Failure(failure: final f):
          _error = f.code;
      }
    });
  }

  Future<void> _run(Future<Result<Object?>> Function() action, {String? success}) async {
    setState(() => _busy = true);
    final result = await action();
    if (!mounted) return;
    setState(() => _busy = false);
    final messenger = ScaffoldMessenger.of(context);
    switch (result) {
      case Success():
        if (success != null) messenger.showSnackBar(SnackBar(content: Text(success)));
        ref.invalidate(myTeamRoleProvider);
        await _load();
      case Failure(failure: final f):
        messenger.showSnackBar(SnackBar(content: Text(context.l10n.teamActionFailed(f.code))));
    }
  }

  Future<bool> _confirm(String message, String action) async =>
      await showDialog<bool>(
        context: context,
        builder: (context) => AlertDialog(
          content: Text(message),
          actions: [
            TextButton(onPressed: () => Navigator.of(context).pop(false), child: Text(context.l10n.bulkCancel)),
            FilledButton(onPressed: () => Navigator.of(context).pop(true), child: Text(action)),
          ],
        ),
      ) ??
      false;

  Future<void> _invite(Team team) async {
    final result = await showModalBottomSheet<(String, TeamRole)>(
      context: context,
      isScrollControlled: true,
      builder: (_) => _InviteSheet(canInviteManagers: team.myRole == TeamRole.owner),
    );
    if (result == null) return;
    await _run(
      () => ref.read(teamRepositoryProvider).invite(result.$1, result.$2),
      success: context.l10n.teamInvited,
    );
  }

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final team = _team;
    final myId = ref.watch(sessionControllerProvider.select((s) => s.user?.id));
    return Scaffold(
      appBar: AppBar(title: Text(l10n.teamTitle)),
      floatingActionButton: team != null && team.myRole.canManage && team.taken < team.maxMembers
          ? FloatingActionButton.extended(
              key: const Key('teamInvite'),
              onPressed: _busy ? null : () => _invite(team),
              icon: const Icon(Icons.person_add_alt),
              label: Text(l10n.teamInvite),
            )
          : null,
      body: SafeArea(
        child: _error != null
            ? Center(child: Text(l10n.teamActionFailed(_error!)))
            : team == null
            ? const Center(child: CircularProgressIndicator())
            : RefreshIndicator(
                onRefresh: _load,
                child: ListView(
                  padding: const EdgeInsets.all(AppSpacing.lg),
                  children: [
                    Text(l10n.teamIntro, style: Theme.of(context).textTheme.bodySmall),
                    const SizedBox(height: AppSpacing.xs),
                    Text(l10n.teamCount(team.taken, team.maxMembers), key: const Key('teamCount')),
                    const SizedBox(height: AppSpacing.md),
                    for (final m in team.members) _member(context, team, m, m.userId == myId),
                    if (team.invitations.isNotEmpty) ...[
                      const SizedBox(height: AppSpacing.md),
                      Text(l10n.teamInvitations, style: Theme.of(context).textTheme.titleSmall),
                      for (final i in team.invitations)
                        Card(
                          child: ListTile(
                            key: Key('teamInvitation-${i.id}'),
                            title: Text('${i.phone} · ${teamRoleLabel(context, i.role)}'),
                            subtitle: i.smsSent
                                ? null
                                : Text(l10n.teamSmsFailed, style: TextStyle(color: Theme.of(context).colorScheme.error)),
                            trailing: Wrap(
                              children: [
                                IconButton(
                                  tooltip: l10n.teamResend,
                                  onPressed: _busy ? null : () => _run(() => ref.read(teamRepositoryProvider).resend(i.id), success: l10n.teamInvited),
                                  icon: const Icon(Icons.refresh),
                                ),
                                IconButton(
                                  tooltip: l10n.teamCancel,
                                  onPressed: _busy ? null : () => _run(() => ref.read(teamRepositoryProvider).cancel(i.id)),
                                  icon: const Icon(Icons.close),
                                ),
                              ],
                            ),
                          ),
                        ),
                    ],
                  ],
                ),
              ),
      ),
    );
  }

  Widget _member(BuildContext context, Team team, TeamMember m, bool isMe) {
    final l10n = context.l10n;
    final removable = !isMe &&
        m.role != TeamRole.owner &&
        (m.role == TeamRole.staff ? team.myRole.canManage : team.myRole == TeamRole.owner);
    final canChangeRole = team.myRole == TeamRole.owner && m.role != TeamRole.owner;
    return Card(
      child: ListTile(
        key: Key('teamMember-${m.userId}'),
        title: Text(isMe ? '${m.name} (${l10n.teamYou})' : m.name),
        subtitle: Text('${m.phone} · ${teamRoleLabel(context, m.role)}'),
        trailing: PopupMenuButton<String>(
          enabled: !_busy && (removable || canChangeRole || (isMe && m.role != TeamRole.owner)),
          onSelected: (action) async {
            switch (action) {
              case 'manager' || 'staff':
                await _run(() => ref.read(teamRepositoryProvider)
                    .changeRole(m.userId, action == 'manager' ? TeamRole.manager : TeamRole.staff));
              case 'remove':
                if (await _confirm(l10n.teamRemoveConfirm(m.name), l10n.teamRemove)) {
                  await _run(() => ref.read(teamRepositoryProvider).remove(m.userId));
                }
              case 'leave':
                if (await _confirm(l10n.teamLeaveConfirm, l10n.teamLeave)) {
                  await _run(() => ref.read(teamRepositoryProvider).remove(m.userId));
                  if (mounted) Navigator.of(context).maybePop();
                }
            }
          },
          itemBuilder: (context) => [
            if (canChangeRole && m.role != TeamRole.manager)
              PopupMenuItem(value: 'manager', child: Text(l10n.teamRoleManager)),
            if (canChangeRole && m.role != TeamRole.staff)
              PopupMenuItem(value: 'staff', child: Text(l10n.teamRoleStaff)),
            if (removable) PopupMenuItem(value: 'remove', child: Text(l10n.teamRemove)),
            if (isMe && m.role != TeamRole.owner) PopupMenuItem(value: 'leave', child: Text(l10n.teamLeave)),
          ],
        ),
      ),
    );
  }
}

class _InviteSheet extends StatefulWidget {
  const _InviteSheet({required this.canInviteManagers});

  final bool canInviteManagers;

  @override
  State<_InviteSheet> createState() => _InviteSheetState();
}

class _InviteSheetState extends State<_InviteSheet> {
  final _phone = TextEditingController();
  TeamRole _role = TeamRole.staff;

  @override
  void dispose() {
    _phone.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final roles = widget.canInviteManagers ? [TeamRole.manager, TeamRole.staff] : [TeamRole.staff];
    return Padding(
      padding: EdgeInsets.only(
        left: AppSpacing.lg,
        right: AppSpacing.lg,
        top: AppSpacing.lg,
        bottom: MediaQuery.viewInsetsOf(context).bottom + AppSpacing.lg,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          TextField(
            key: const Key('invitePhone'),
            controller: _phone,
            keyboardType: TextInputType.phone,
            decoration: InputDecoration(labelText: l10n.teamPhone, hintText: '+994 50 123 45 67'),
            onChanged: (_) => setState(() {}),
          ),
          const SizedBox(height: AppSpacing.sm),
          for (final r in roles)
            ListTile(
              key: Key('inviteRole-${r.code}'),
              contentPadding: EdgeInsets.zero,
              leading: Icon(_role == r ? Icons.radio_button_checked : Icons.radio_button_unchecked),
              title: Text(teamRoleLabel(context, r)),
              subtitle: Text(r == TeamRole.manager ? l10n.teamRoleManagerHint : l10n.teamRoleStaffHint),
              onTap: () => setState(() => _role = r),
            ),
          const SizedBox(height: AppSpacing.sm),
          FilledButton(
            onPressed: _phone.text.trim().isEmpty ? null : () => Navigator.of(context).pop((_phone.text.trim(), _role)),
            child: Text(l10n.teamSend),
          ),
        ],
      ),
    );
  }
}
