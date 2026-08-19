import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/shimmer_box.dart';
import 'package:avtoline_mobile/src/app/widgets/sign_in_required_view.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/features/profile/domain/account_profile.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/profile_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/notifications/presentation/notification_providers.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final session = ref.watch(sessionControllerProvider);
    final authenticated = session.status == SessionStatus.authenticated;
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
                const _ProfileSkeleton()
              else if (controller.profile
                  case final AccountProfile profile) ...[
                if (profile.isDealer) ...[
                  _SectionLabel(context.l10n.profileBusinessSection),
                  const SizedBox(height: AppSpacing.xs),
                  _DealerIdentityCard(profile: profile),
                  const SizedBox(height: AppSpacing.sm),
                  _DealerToolCard(
                    icon: Icons.dashboard_outlined,
                    title: context.l10n.dashboardTitle,
                    onTap: () => const DashboardRoute().push<void>(context),
                  ),
                  // Same restriction as web's dashboard sidebar (NAV_ITEMS
                  // forType: 'SHOWROOM') — an Importer has no salon/public
                  // storefront concept, only order-eligible-brand listings.
                  if (profile.businessType != 'IMPORTER') ...[
                    const SizedBox(height: AppSpacing.xs),
                    _DealerToolCard(
                      icon: Icons.storefront_outlined,
                      title: context.l10n.salonTitle,
                      onTap: () => const SalonRoute().push<void>(context),
                    ),
                  ],
                  const SizedBox(height: AppSpacing.lg),
                ] else ...[
                  _BusinessEntryCard(
                    onTap: () =>
                        const BusinessApplicationRoute().push<void>(context),
                  ),
                  const SizedBox(height: AppSpacing.lg),
                ],
                _ListingSummary(profile: profile),
                const SizedBox(height: AppSpacing.lg),
                _DealerToolCard(
                  icon: Icons.favorite_border,
                  title: context.l10n.favoritesTitle,
                  onTap: () => const FavoritesRoute().push<void>(context),
                ),
                const SizedBox(height: AppSpacing.xs),
                _DealerToolCard(
                  icon: Icons.storefront_outlined,
                  title: context.l10n.dealerDirectoryTitle,
                  onTap: () => const DealerDirectoryRoute().push<void>(context),
                ),
                const SizedBox(height: AppSpacing.xs),
                _DealerToolCard(
                  icon: Icons.person_outline,
                  title: context.l10n.profilePersonalSection,
                  onTap: () => const PersonalProfileRoute().push<void>(context),
                ),
                const SizedBox(height: AppSpacing.xs),
                _DealerToolCard(
                  icon: Icons.settings_outlined,
                  title: context.l10n.settingsTitle,
                  onTap: () => const SettingsRoute().push<void>(context),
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
              const SizedBox(height: AppSpacing.lg),
              const Divider(),
              const SizedBox(height: AppSpacing.xs),
              Center(
                child: TextButton.icon(
                  onPressed: () async {
                    await ref.read(pushLifecycleCoordinatorProvider).revoke();
                    await session.logout();
                  },
                  icon: const Icon(Icons.logout),
                  label: Text(context.l10n.authLogout),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  String _errorMessage(BuildContext context, AppFailure failure) =>
      switch (failure.code) {
        'network.unavailable' => context.l10n.profileNetworkError,
        _ => context.l10n.profileSaveError,
      };
}

/// Shaped like the eventual content (identity/entry card + stats card +
/// tool card) so the static "Çıxış et" button below doesn't jump down once
/// the profile loads — a bare spinner reserved almost no height, so the
/// button visibly popped from near the top of the screen down to its real
/// position the moment the real content replaced it.
class _ProfileSkeleton extends StatelessWidget {
  const _ProfileSkeleton();

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(AppSpacing.md),
            child: Row(
              children: [
                const ShimmerBox(width: 24, height: 24, borderRadius: AppRadii.sm),
                const SizedBox(width: AppSpacing.sm),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: const [
                      ShimmerBox(height: 16, width: 160),
                      SizedBox(height: AppSpacing.xs),
                      ShimmerBox(height: 12, width: 100),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: AppSpacing.lg),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(AppSpacing.md),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceAround,
              children: [
                for (var i = 0; i < 3; i++)
                  const Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      ShimmerBox(height: 20, width: 32),
                      SizedBox(height: AppSpacing.xs),
                      ShimmerBox(height: 12, width: 60),
                    ],
                  ),
              ],
            ),
          ),
        ),
        const SizedBox(height: AppSpacing.lg),
        Card(
          child: ListTile(
            leading: const ShimmerBox(
              width: 24,
              height: 24,
              borderRadius: AppRadii.sm,
            ),
            title: const ShimmerBox(height: 14, width: 120),
          ),
        ),
      ],
    ),
  );
}

/// The mobile app previously showed zero indication of business status —
/// an already-approved dealer saw the exact same screen as any buyer,
/// including an "apply to become a business" prompt inviting them to apply
/// for something they already are.
class _SectionLabel extends StatelessWidget {
  const _SectionLabel(this.label);
  final String label;

  @override
  Widget build(BuildContext context) =>
      Text(label, style: Theme.of(context).textTheme.titleSmall);
}

class _DealerIdentityCard extends StatelessWidget {
  const _DealerIdentityCard({required this.profile});

  final AccountProfile profile;

  @override
  Widget build(BuildContext context) {
    final typeLabel = profile.businessType == 'IMPORTER'
        ? context.l10n.businessTypeImporter
        : context.l10n.businessTypeShowroom;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.md),
        child: Row(
          children: [
            const Icon(Icons.storefront),
            const SizedBox(width: AppSpacing.sm),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    profile.companyName ?? typeLabel,
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                  Text(typeLabel, style: Theme.of(context).textTheme.bodySmall),
                ],
              ),
            ),
            if (profile.dealerVerified)
              Tooltip(
                message: context.l10n.detailVerifiedDealer,
                child: Icon(
                  Icons.verified,
                  color: Theme.of(context).colorScheme.primary,
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _DealerToolCard extends StatelessWidget {
  const _DealerToolCard({
    required this.icon,
    required this.title,
    required this.onTap,
  });

  final IconData icon;
  final String title;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Card(
    child: ListTile(
      leading: Icon(icon),
      title: Text(title),
      trailing: const Icon(Icons.chevron_right),
      onTap: onTap,
    ),
  );
}

class _BusinessEntryCard extends StatelessWidget {
  const _BusinessEntryCard({required this.onTap});

  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Card(
    child: ListTile(
      leading: const Icon(Icons.storefront_outlined),
      title: Text(context.l10n.businessEntryTitle),
      subtitle: Text(context.l10n.businessEntryDescription),
      trailing: const Icon(Icons.chevron_right),
      onTap: onTap,
    ),
  );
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
