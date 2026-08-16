import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/shimmer_box.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/telemetry/telemetry_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_providers.dart';
import 'package:avtoline_mobile/src/features/notifications/presentation/notification_providers.dart';
import 'package:avtoline_mobile/src/features/profile/domain/account_profile.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/profile_providers.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/widgets/account_deletion_card.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/widgets/profile_form.dart';

/// A dedicated screen for the account's personal fields (name/email/phone)
/// and account deletion — split out from the main Profil screen so a
/// dealer's business tools (Dashboard/Salon) aren't mixed in with personal
/// settings, and so "delete my account" sits behind a deliberate tap
/// instead of always being visible on the first screen a user lands on.
class PersonalProfileScreen extends ConsumerWidget {
  const PersonalProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final controller = ref.watch(profileControllerProvider);
    return Scaffold(
      appBar: AppBar(title: Text(context.l10n.profilePersonalSection)),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(AppSpacing.lg),
          children: [
            if (controller.loading && controller.profile == null)
              const _PersonalProfileSkeleton()
            else if (controller.profile case final AccountProfile profile) ...[
              ProfileForm(
                profile: profile,
                saving: controller.saving,
                onSave: (draft) => _save(context, controller.save(draft)),
              ),
              const SizedBox(height: AppSpacing.lg),
              AccountDeletionCard(
                canDelete: profile.canDeleteAccount,
                sendingCode: controller.sendingDeletionOtp,
                deleting: controller.deleting,
                onSendCode: controller.sendDeletionOtp,
                onDelete: controller.deleteAccount,
                onDeleted: () => _finishDeletion(context, ref, profile.id),
              ),
            ] else
              Center(
                child: OutlinedButton(
                  onPressed: controller.load,
                  child: Text(context.l10n.catalogRetry),
                ),
              ),
            if (controller.failure case final failure?) ...[
              const SizedBox(height: AppSpacing.md),
              Text(
                _errorMessage(context, failure),
                style: TextStyle(color: Theme.of(context).colorScheme.error),
              ),
            ],
          ],
        ),
      ),
    );
  }

  Future<void> _finishDeletion(
    BuildContext context,
    WidgetRef ref,
    int ownerId,
  ) async {
    await ref.read(pushLifecycleCoordinatorProvider).revoke();
    await ref.read(listingDraftStoreProvider).clearAllForOwner(ownerId);
    await ref.read(telemetryConsentStoreProvider).clear();
    await ref.read(sessionControllerProvider).accountDeleted();
    if (context.mounted) const HomeRoute().go(context);
  }

  Future<void> _save(BuildContext context, Future<bool> operation) async {
    final saved = await operation;
    if (!context.mounted || !saved) return;
    ScaffoldMessenger.of(
      context,
    ).showSnackBar(SnackBar(content: Text(context.l10n.profileSaved)));
  }

  String _errorMessage(BuildContext context, AppFailure failure) =>
      switch (failure.code) {
        'auth.email_in_use' => context.l10n.profileEmailInUse,
        'validation.email' => context.l10n.profileEmailInvalid,
        'validation.name_profane' => context.l10n.profileNameInvalid,
        'network.unavailable' => context.l10n.profileNetworkError,
        'auth.otp_invalid' => context.l10n.authOtpInvalid,
        'auth.otp_expired' => context.l10n.authOtpExpired,
        'auth.otp_limit_exceeded' => context.l10n.authOtpLimit,
        'auth.otp_rate_limit' => context.l10n.authOtpRateLimit,
        'account.delete_blocked' => context.l10n.accountDeleteBlocked,
        _ => context.l10n.profileSaveError,
      };
}

/// Mirrors ProfileForm's four text fields plus AccountDeletionCard's card
/// footprint, instead of a bare spinner in an otherwise-empty page.
class _PersonalProfileSkeleton extends StatelessWidget {
  const _PersonalProfileSkeleton();

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (var i = 0; i < 4; i++) ...[
          const ShimmerBox(height: 56),
          const SizedBox(height: AppSpacing.md),
        ],
        const SizedBox(height: AppSpacing.sm),
        const Card(
          child: Padding(
            padding: EdgeInsets.all(AppSpacing.md),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                ShimmerBox(height: 16, width: 160),
                SizedBox(height: AppSpacing.xs),
                ShimmerBox(height: 12),
                SizedBox(height: AppSpacing.sm),
                ShimmerBox(height: 40),
              ],
            ),
          ),
        ),
      ],
    ),
  );
}
