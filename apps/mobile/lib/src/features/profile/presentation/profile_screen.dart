import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/sign_in_required_view.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/features/profile/domain/account_profile.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/profile_providers.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/widgets/profile_form.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/widgets/account_deletion_card.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_providers.dart';
import 'package:avtoline_mobile/src/features/notifications/presentation/notification_providers.dart';
import 'package:avtoline_mobile/src/core/telemetry/telemetry_providers.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authenticated =
        ref.watch(sessionControllerProvider).status ==
        SessionStatus.authenticated;
    if (!authenticated) {
      return Scaffold(
        appBar: AppBar(title: Text(context.l10n.profileTitle)),
        body: SignInRequiredView(
          onSignIn: () => const OtpRoute().push<void>(context),
        ),
      );
    }
    final controller = ref.watch(profileControllerProvider);
    return Scaffold(
      appBar: AppBar(title: Text(context.l10n.profileTitle)),
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: controller.load,
          child: ListView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.all(AppSpacing.lg),
            children: [
              if (controller.loading && controller.profile == null)
                const Center(child: CircularProgressIndicator())
              else if (controller.profile
                  case final AccountProfile profile) ...[
                ProfileForm(
                  profile: profile,
                  saving: controller.saving,
                  onSave: (draft) => _save(context, controller.save(draft)),
                ),
                const SizedBox(height: AppSpacing.lg),
                _ListingSummary(profile: profile),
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
                _LoadError(onRetry: controller.load),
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

class _ListingSummary extends StatelessWidget {
  const _ListingSummary({required this.profile});

  final AccountProfile profile;

  @override
  Widget build(BuildContext context) => Card(
    child: Padding(
      padding: const EdgeInsets.all(AppSpacing.md),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceAround,
        children: [
          _Stat(context.l10n.profileListingsTotal, profile.totalListings),
          _Stat(context.l10n.profileListingsActive, profile.activeListings),
          _Stat(context.l10n.profileListingsPending, profile.pendingListings),
        ],
      ),
    ),
  );
}

class _Stat extends StatelessWidget {
  const _Stat(this.label, this.value);
  final String label;
  final int value;

  @override
  Widget build(BuildContext context) => Flexible(
    child: Column(
      children: [
        Text('$value', style: Theme.of(context).textTheme.titleLarge),
        Text(label, textAlign: TextAlign.center),
      ],
    ),
  );
}

class _LoadError extends StatelessWidget {
  const _LoadError({required this.onRetry});
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => Center(
    child: OutlinedButton(
      onPressed: onRetry,
      child: Text(context.l10n.catalogRetry),
    ),
  );
}
