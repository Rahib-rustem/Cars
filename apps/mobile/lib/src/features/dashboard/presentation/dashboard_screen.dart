import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/sign_in_required_view.dart';
import 'package:avtoline_mobile/src/core/media/app_network_image.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dashboard_listing.dart';
import 'package:avtoline_mobile/src/features/dashboard/presentation/dashboard_controller.dart';
import 'package:avtoline_mobile/src/features/dashboard/presentation/dashboard_providers.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing.dart';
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
              _StatsSection(controller: controller),
              const SizedBox(height: AppSpacing.lg),
              _RecentListingsSection(controller: controller),
              const SizedBox(height: AppSpacing.lg),
              _RecentInquiriesSection(controller: controller),
            ],
          ),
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
      return const Center(child: CircularProgressIndicator());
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
          color: Colors.green,
        ),
        _StatCard(
          label: context.l10n.dashboardPendingListings,
          value: stats.pendingListings,
          icon: Icons.schedule,
          color: Colors.orange,
        ),
        _StatCard(
          label: context.l10n.dashboardViews,
          value: stats.totalViews,
          icon: Icons.visibility_outlined,
          color: Colors.blue,
        ),
        _StatCard(
          label: context.l10n.dashboardInquiriesThisMonth,
          value: stats.inquiriesThisMonth,
          icon: Icons.chat_bubble_outline,
          color: Colors.purple,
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

class _RecentListingsSection extends StatelessWidget {
  const _RecentListingsSection({required this.controller});

  final DashboardController controller;

  @override
  Widget build(BuildContext context) => _Section(
    title: context.l10n.dashboardRecentListings,
    onViewAll: () => const ManagedListingsRoute().push<void>(context),
    child: controller.listingsLoading && controller.listings.isEmpty
        ? const Center(child: CircularProgressIndicator())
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
    trailing: _StatusChip(status: listing.status),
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

class _StatusChip extends StatelessWidget {
  const _StatusChip({required this.status});

  final ManagedListingStatus status;

  @override
  Widget build(BuildContext context) => Chip(
    visualDensity: VisualDensity.compact,
    label: Text(switch (status) {
      ManagedListingStatus.pendingReview =>
        context.l10n.managedListingStatusPending,
      ManagedListingStatus.active => context.l10n.managedListingStatusActive,
      ManagedListingStatus.sold => context.l10n.managedListingStatusSold,
      ManagedListingStatus.rejected =>
        context.l10n.managedListingStatusRejected,
      ManagedListingStatus.archived =>
        context.l10n.managedListingStatusArchived,
    }),
  );
}

class _RecentInquiriesSection extends StatelessWidget {
  const _RecentInquiriesSection({required this.controller});

  final DashboardController controller;

  @override
  Widget build(BuildContext context) => _Section(
    title: context.l10n.dashboardRecentInquiries,
    onViewAll: () => const InquiriesRoute().push<void>(context),
    child: controller.inquiriesLoading && controller.inquiries.isEmpty
        ? const Center(child: CircularProgressIndicator())
        : controller.inquiriesFailure != null && controller.inquiries.isEmpty
        ? _SectionError(onRetry: controller.load)
        : controller.inquiries.isEmpty
        ? Text(context.l10n.dashboardNoResults)
        : Column(
            children: [
              for (final inquiry in controller.inquiries)
                _InquiryRow(inquiry: inquiry),
            ],
          ),
  );
}

class _InquiryRow extends StatelessWidget {
  const _InquiryRow({required this.inquiry});

  final InquiryThread inquiry;

  @override
  Widget build(BuildContext context) => ListTile(
    contentPadding: EdgeInsets.zero,
    tileColor: inquiry.read
        ? null
        : Theme.of(context).colorScheme.primaryContainer.withValues(alpha: 0.3),
    leading: CircleAvatar(child: Text(_initials(inquiry.contactName))),
    title: Text(
      inquiry.contactName.isEmpty ? inquiry.listingTitle : inquiry.contactName,
    ),
    subtitle: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (inquiry.listingTitle.isNotEmpty)
          Row(
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(4),
                child: SizedBox.square(
                  dimension: 18,
                  child: AppNetworkImage(
                    url: inquiry.listingImageUrl,
                    memoryWidth: 60,
                  ),
                ),
              ),
              const SizedBox(width: AppSpacing.xs),
              Expanded(
                child: Text(
                  inquiry.listingTitle,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ),
            ],
          ),
        Text(inquiry.preview, maxLines: 1, overflow: TextOverflow.ellipsis),
      ],
    ),
    isThreeLine: true,
    trailing: inquiry.read
        ? null
        : const Icon(Icons.circle, size: 10, color: Colors.blue),
    onTap: () => InquiryDetailRoute(inquiryId: inquiry.id).push<void>(context),
  );

  String _initials(String name) {
    final trimmed = name.trim();
    return trimmed.isEmpty ? '?' : trimmed.substring(0, 1).toUpperCase();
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
