import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing.dart';

/// Shared by the dashboard's "Recent Listings" row and the full "Elanlarım"
/// list — was two near-identical, colorless `_StatusChip` widgets, so a
/// rejected listing looked the same as an active one at a glance. Colors
/// match web's status pills (`MyListingsView.tsx` `STATUS_COLOR`).
class ManagedListingStatusChip extends StatelessWidget {
  const ManagedListingStatusChip({required this.status, super.key});

  final ManagedListingStatus status;

  @override
  Widget build(BuildContext context) {
    final color = switch (status) {
      ManagedListingStatus.draft => AppColors.mutedInk,
      ManagedListingStatus.pendingReview => AppColors.warning,
      ManagedListingStatus.active => AppColors.success,
      ManagedListingStatus.sold => AppColors.info,
      ManagedListingStatus.rejected => AppColors.danger,
      ManagedListingStatus.archived => AppColors.mutedInk,
      // Matches web's STATUS_COLOR (MyListingsView.tsx): 'gray', same as archived.
      ManagedListingStatus.expired => AppColors.mutedInk,
    };
    final label = switch (status) {
      ManagedListingStatus.draft => context.l10n.managedListingStatusDraft,
      ManagedListingStatus.pendingReview =>
        context.l10n.managedListingStatusPending,
      ManagedListingStatus.active => context.l10n.managedListingStatusActive,
      ManagedListingStatus.sold => context.l10n.managedListingStatusSold,
      ManagedListingStatus.rejected =>
        context.l10n.managedListingStatusRejected,
      ManagedListingStatus.archived =>
        context.l10n.managedListingStatusArchived,
      ManagedListingStatus.expired =>
        context.l10n.managedListingStatusExpired,
    };
    return Chip(
      visualDensity: VisualDensity.compact,
      backgroundColor: color.withValues(alpha: 0.12),
      side: BorderSide.none,
      label: Text(
        label,
        style: Theme.of(
          context,
        ).textTheme.labelMedium?.copyWith(color: color, fontWeight: FontWeight.w600),
      ),
    );
  }
}
