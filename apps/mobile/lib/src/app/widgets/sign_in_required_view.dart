import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';

/// Shown in place of a tab's content when it requires an authenticated
/// session (Sorğular, Profil) — these are always reachable from the bottom
/// nav now, unlike before when they were simply hidden while anonymous.
class SignInRequiredView extends StatelessWidget {
  const SignInRequiredView({required this.onSignIn, super.key});

  final VoidCallback onSignIn;

  @override
  Widget build(BuildContext context) => Center(
    child: Padding(
      padding: const EdgeInsets.all(AppSpacing.lg),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            context.l10n.authSignInRequired,
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.bodyLarge,
          ),
          const SizedBox(height: AppSpacing.md),
          FilledButton(
            onPressed: onSignIn,
            child: Text(context.l10n.authSignIn),
          ),
        ],
      ),
    ),
  );
}
