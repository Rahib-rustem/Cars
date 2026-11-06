import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/team/domain/team_models.dart';
import 'package:avtoline_mobile/src/features/team/presentation/team_providers.dart';
import 'package:avtoline_mobile/src/features/team/presentation/team_role_label.dart';

/// Invitations to a salon's team for the signed-in user — web's `/devet`.
class TeamInvitationsScreen extends ConsumerStatefulWidget {
  const TeamInvitationsScreen({super.key});

  @override
  ConsumerState<TeamInvitationsScreen> createState() => _TeamInvitationsScreenState();
}

class _TeamInvitationsScreenState extends ConsumerState<TeamInvitationsScreen> {
  List<MyTeamInvite>? _items;
  String? _error;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final result = await ref.read(teamRepositoryProvider).myInvitations();
    if (!mounted) return;
    setState(() {
      switch (result) {
        case Success(value: final v):
          _items = v;
        case Failure(failure: final f):
          _error = f.code;
      }
    });
  }

  Future<void> _accept(MyTeamInvite invite) async {
    setState(() {
      _busy = true;
      _error = null;
    });
    final result = await ref.read(teamRepositoryProvider).accept(invite.id);
    if (!mounted) return;
    switch (result) {
      case Success():
        // The account is now a salon member (role DEALER) — refresh the session, open the panel.
        await ref.read(sessionControllerProvider).resume();
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(context.l10n.teamAccepted)));
        const DashboardRoute().go(context);
      case Failure(failure: final f):
        setState(() {
          _busy = false;
          _error = f.code;
        });
    }
  }

  Future<void> _decline(MyTeamInvite invite) async {
    setState(() => _busy = true);
    await ref.read(teamRepositoryProvider).decline(invite.id);
    if (!mounted) return;
    setState(() => _busy = false);
    await _load();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final items = _items;
    return Scaffold(
      appBar: AppBar(title: Text(l10n.teamMyInvitationsTitle)),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(AppSpacing.lg),
          children: [
            if (_error != null)
              Text(
                l10n.teamActionFailed(_error!),
                key: const Key('teamInvitationsError'),
                style: TextStyle(color: Theme.of(context).colorScheme.error),
              ),
            if (items == null && _error == null) const Center(child: CircularProgressIndicator()),
            if (items != null && items.isEmpty) Text(l10n.teamMyInvitationsNone),
            for (final i in items ?? const <MyTeamInvite>[])
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(AppSpacing.sm),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(l10n.teamMyInvitationAs(i.salonName, teamRoleLabel(context, i.role)),
                          style: Theme.of(context).textTheme.titleSmall),
                      const SizedBox(height: AppSpacing.sm),
                      Wrap(
                        spacing: AppSpacing.sm,
                        children: [
                          FilledButton(
                            key: Key('acceptInvitation-${i.id}'),
                            onPressed: _busy ? null : () => _accept(i),
                            child: Text(l10n.teamAccept),
                          ),
                          OutlinedButton(onPressed: _busy ? null : () => _decline(i), child: Text(l10n.teamDecline)),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
