import 'package:flutter/widgets.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/features/team/domain/team_models.dart';

String teamRoleLabel(BuildContext context, TeamRole role) => switch (role) {
  TeamRole.owner => context.l10n.teamRoleOwner,
  TeamRole.manager => context.l10n.teamRoleManager,
  TeamRole.staff => context.l10n.teamRoleStaff,
};
