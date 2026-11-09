import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/managed_listing_status_chip.dart';
import 'package:avtoline_mobile/src/app/widgets/shimmer_box.dart';
import 'package:avtoline_mobile/src/app/widgets/sign_in_required_view.dart';
import 'package:avtoline_mobile/src/core/media/app_network_image.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dashboard_listing.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/listing_stats.dart';
import 'package:avtoline_mobile/src/features/dashboard/presentation/dashboard_controller.dart';
import 'package:avtoline_mobile/src/features/dashboard/presentation/dashboard_providers.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/profile_providers.dart';

class DashboardScreen extends ConsumerWidget {
  const DashboardScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authenticated =
        ref.watch(sessionControllerProvider).status ==
        SessionStatus.authenticated;
    if (!authenticated) {
      return Scaffold(
        appBar: AppBar(title: Text(context.l10n.dashboardTitle)),
        body: SignInRequiredView(
          onSignIn: () => const OtpRoute().push<void>(context),
        ),
      );
    }
    final controller = ref.watch(dashboardControllerProvider);
    final companyName = ref
        .watch(profileControllerProvider)
        .profile
        ?.companyName;
    return Scaffold(
      appBar: AppBar(
        title: Text(context.l10n.dashboardTitle),
        bottom: companyName == null
            ? null
            : PreferredSize(
                preferredSize: const Size.fromHeight(20),
                child: Padding(
                  padding: const EdgeInsets.only(bottom: AppSpacing.sm),
                  child: Text(
                    companyName,
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                ),
              ),
        actions: [
          IconButton(
            key: const Key('dashboardTeam'),
            onPressed: () => const TeamRoute().push<void>(context),
            icon: const Icon(Icons.groups_outlined),
            tooltip: context.l10n.teamTitle,
          ),
          IconButton(
            onPressed: () => const CreateListingRoute().push<void>(context),
            icon: const Icon(Icons.add),
            tooltip: context.l10n.listingCreateTitle,
          ),
        ],
      ),
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: controller.load,
          child: ListView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.all(AppSpacing.lg),
            children: [
              _ActivitySection(controller: controller),
              const SizedBox(height: AppSpacing.lg),
              _StatsSection(controller: controller),
              const SizedBox(height: AppSpacing.lg),
              _RecentListingsSection(controller: controller),
            ],
          ),
        ),
      ),
    );
  }
}

/// Views / phone reveals / favorites / inquiries for the last 7 or 30 days,
/// each against the window before — same cards and rule as web's
/// `ActivityStats`.
class _ActivitySection extends StatelessWidget {
  const _ActivitySection({required this.controller});

  final DashboardController controller;

  @override
  Widget build(BuildContext context) {
    final stats = controller.stats;
    if (stats == null) return const SizedBox.shrink();
    final l10n = context.l10n;
    final metrics = <(String, int, int, IconData, Color)>[
      (
        l10n.dashboardStatViews,
        stats.current.views,
        stats.previous.views,
        Icons.visibility_outlined,
        AppColors.info,
      ),
      (
        l10n.dashboardStatPhoneReveals,
        stats.current.phoneReveals,
        stats.previous.phoneReveals,
        Icons.phone_outlined,
        AppColors.success,
      ),
      (
        l10n.dashboardStatFavorites,
        stats.current.favorites,
        stats.previous.favorites,
        Icons.favorite_border,
        AppColors.danger,
      ),
      (
        l10n.dashboardStatInquiries,
        stats.current.inquiries,
        stats.previous.inquiries,
        Icons.chat_bubble_outline,
        AppColors.warning,
      ),
    ];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          l10n.dashboardActivityTitle,
          style: Theme.of(context).textTheme.titleMedium,
        ),
        const SizedBox(height: AppSpacing.sm),
        SegmentedButton<StatsPeriod>(
          showSelectedIcon: false,
          segments: [
            ButtonSegment(
              value: StatsPeriod.d7,
              label: Text(l10n.dashboardPeriod7d),
            ),
            ButtonSegment(
              value: StatsPeriod.d30,
              label: Text(l10n.dashboardPeriod30d),
            ),
          ],
          selected: {controller.period},
          onSelectionChanged: (selection) =>
              controller.changePeriod(selection.first),
        ),
        const SizedBox(height: AppSpacing.sm),
        AnimatedOpacity(
          opacity: controller.statsLoading ? 0.6 : 1,
          duration: const Duration(milliseconds: 150),
          child: GridView.count(
            crossAxisCount: 2,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            mainAxisSpacing: AppSpacing.sm,
            crossAxisSpacing: AppSpacing.sm,
            childAspectRatio: 1.45,
            children: [
              for (final (label, current, previous, icon, color) in metrics)
                _ActivityCard(
                  label: label,
                  value: current,
                  delta: StatsDelta.of(current, previous),
                  icon: icon,
                  color: color,
                ),
            ],
          ),
        ),
        if (controller.statsFailure != null)
          Padding(
            padding: const EdgeInsets.only(top: AppSpacing.xs),
            child: Text(
              l10n.dashboardStatsLoadFailed(controller.statsFailure!.code),
              style: TextStyle(color: Theme.of(context).colorScheme.error),
            ),
          ),
      ],
    );
  }
}

class _ActivityCard extends StatelessWidget {
  const _ActivityCard({
    required this.label,
    required this.value,
    required this.delta,
    required this.icon,
    required this.color,
  });

  final String label;
  final int value;
  final StatsDelta delta;
  final IconData icon;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final theme = Theme.of(context);
    final (deltaText, deltaColor) = switch (delta) {
      StatsUp(:final percent) => ('▲ $percent% ${l10n.dashboardStatVsPrevious}', AppColors.success),
      StatsDown(:final percent) => ('▼ $percent% ${l10n.dashboardStatVsPrevious}', theme.colorScheme.error),
      StatsNew() => ('${l10n.dashboardStatNew} · ${l10n.dashboardStatVsPrevious}', AppColors.success),
      StatsSame() => (l10n.dashboardStatNoChange, theme.hintColor),
    };
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.sm),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(icon, color: color, size: 18),
                const SizedBox(width: AppSpacing.xs),
                Expanded(
                  child: Text(
                    label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: theme.textTheme.bodySmall,
                  ),
                ),
              ],
            ),
            const Spacer(),
            Text(
              NumberFormat.decimalPattern(l10n.localeName).format(value),
              style: theme.textTheme.titleLarge,
            ),
            Text(
              deltaText,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: theme.textTheme.labelSmall?.copyWith(color: deltaColor),
            ),
          ],
        ),
      ),
    );
  }
}

class _StatsSection extends StatelessWidget {
  const _StatsSection({required this.controller});

  final DashboardController controller;

  @override
  Widget build(BuildContext context) {
    if (controller.statsLoading && controller.stats == null) {
      return const _StatsSkeleton();
    }
    if (controller.statsFailure != null && controller.stats == null) {
      return _SectionError(onRetry: controller.load);
    }
    final stats = controller.stats;
    if (stats == null) return const SizedBox.shrink();
    return GridView.count(
      crossAxisCount: 2,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      mainAxisSpacing: AppSpacing.sm,
      crossAxisSpacing: AppSpacing.sm,
      childAspectRatio: 1.7,
      children: [
        _StatCard(
          label: context.l10n.dashboardActiveListings,
          value: stats.activeListings,
          icon: Icons.directions_car_outlined,
          color: AppColors.success,
        ),
        _StatCard(
          label: context.l10n.dashboardPendingListings,
          value: stats.pendingListings,
          icon: Icons.schedule,
          color: AppColors.warning,
        ),
        _StatCard(
          label: context.l10n.dashboardViews,
          value: stats.totalViews,
          icon: Icons.visibility_outlined,
          color: AppColors.info,
        ),
      ],
    );
  }
}

class _StatCard extends StatelessWidget {
  const _StatCard({
    required this.label,
    required this.value,
    required this.icon,
    required this.color,
  });

  final String label;
  final int value;
  final IconData icon;
  final Color color;

  @override
  Widget build(BuildContext context) => Card(
    child: Padding(
      padding: const EdgeInsets.all(AppSpacing.sm),
      child: Row(
        children: [
          CircleAvatar(
            backgroundColor: color.withValues(alpha: 0.12),
            child: Icon(icon, color: color, size: 20),
          ),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text('$value', style: Theme.of(context).textTheme.titleLarge),
                Text(
                  label,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ],
            ),
          ),
        ],
      ),
    ),
  );
}

class _StatsSkeleton extends StatelessWidget {
  const _StatsSkeleton();

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: GridView.count(
      crossAxisCount: 2,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      mainAxisSpacing: AppSpacing.sm,
      crossAxisSpacing: AppSpacing.sm,
      childAspectRatio: 1.7,
      children: List.generate(
        4,
        (_) => Card(
          child: Padding(
            padding: const EdgeInsets.all(AppSpacing.sm),
            child: Row(
              children: [
                const ShimmerBox(
                  width: 36,
                  height: 36,
                  borderRadius: AppRadii.pill,
                ),
                const SizedBox(width: AppSpacing.sm),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: const [
                      ShimmerBox(width: 32, height: 20),
                      SizedBox(height: AppSpacing.xs),
                      ShimmerBox(height: 12),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}

/// Mirrors the shape both `_ListingRow` and `_InquiryRow` share (a 56px
/// leading thumbnail + two lines of text) closely enough to serve either
/// section's loading state without needing two near-identical skeletons.
class _RowSkeleton extends StatelessWidget {
  const _RowSkeleton();

  static const _rows = 3;

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: Column(
      children: List.generate(
        _rows,
        (_) => Padding(
          padding: const EdgeInsets.symmetric(vertical: AppSpacing.xs),
          child: Row(
            children: [
              const ShimmerBox(width: 56, height: 56),
              const SizedBox(width: AppSpacing.sm),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: const [
                    ShimmerBox(height: 14, width: 160),
                    SizedBox(height: AppSpacing.xs),
                    ShimmerBox(height: 12, width: 100),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    ),
  );
}

class _RecentListingsSection extends StatelessWidget {
  const _RecentListingsSection({required this.controller});

  final DashboardController controller;

  @override
  Widget build(BuildContext context) => _Section(
    title: context.l10n.dashboardRecentListings,
    onViewAll: () => const ManagedListingsRoute().push<void>(context),
    child: controller.listingsLoading && controller.listings.isEmpty
        ? const _RowSkeleton()
        : controller.listingsFailure != null && controller.listings.isEmpty
        ? _SectionError(onRetry: controller.load)
        : controller.listings.isEmpty
        ? Text(context.l10n.dashboardNoResults)
        : Column(
            children: [
              for (final listing in controller.listings)
                _ListingRow(listing: listing),
            ],
          ),
  );
}

class _ListingRow extends StatelessWidget {
  const _ListingRow({required this.listing});

  final DashboardListing listing;

  @override
  Widget build(BuildContext context) => ListTile(
    contentPadding: EdgeInsets.zero,
    leading: ClipRRect(
      borderRadius: BorderRadius.circular(AppRadii.sm),
      child: SizedBox.square(
        dimension: 56,
        child: AppNetworkImage(url: listing.primaryImageUrl, memoryWidth: 160),
      ),
    ),
    title: Text(
      [listing.title, if (listing.year != null) '${listing.year}'].join(' '),
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
    ),
    subtitle: Text(_subtitle(context)),
    trailing: ManagedListingStatusChip(status: listing.status),
    onTap: () => EditListingRoute(listingId: listing.id).push<void>(context),
  );

  String _subtitle(BuildContext context) {
    final locale = context.l10n.localeName;
    final parts = <String>[
      if (listing.price != null)
        '${NumberFormat.decimalPattern(locale).format(listing.price)} '
            '${listing.currency ?? 'AZN'}',
      if (listing.mileage != null)
        '${NumberFormat.decimalPattern(locale).format(listing.mileage)} '
            '${listing.mileageUnit ?? 'km'}',
    ];
    return parts.join(' · ');
  }
}

class _Section extends StatelessWidget {
  const _Section({
    required this.title,
    required this.onViewAll,
    required this.child,
  });

  final String title;
  final VoidCallback onViewAll;
  final Widget child;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(title, style: Theme.of(context).textTheme.titleMedium),
          TextButton(
            onPressed: onViewAll,
            child: Text(context.l10n.dashboardViewAll),
          ),
        ],
      ),
      child,
    ],
  );
}

class _SectionError extends StatelessWidget {
  const _SectionError({required this.onRetry});

  final Future<void> Function() onRetry;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: AppSpacing.sm),
    child: OutlinedButton(
      onPressed: onRetry,
      child: Text(context.l10n.catalogRetry),
    ),
  );
}
