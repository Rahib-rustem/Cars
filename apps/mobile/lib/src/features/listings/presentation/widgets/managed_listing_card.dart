import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/media/app_network_image.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing.dart';

class ManagedListingCard extends StatelessWidget {
  const ManagedListingCard({required this.listing, this.onEdit, super.key});

  final ManagedListing listing;
  final VoidCallback? onEdit;

  @override
  Widget build(BuildContext context) => Card(
    clipBehavior: Clip.antiAlias,
    child: Padding(
      padding: const EdgeInsets.all(AppSpacing.sm),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(AppRadii.sm),
                child: SizedBox.square(
                  dimension: 88,
                  child: AppNetworkImage(
                    url: listing.primaryImageUrl,
                    memoryWidth: 240,
                  ),
                ),
              ),
              const SizedBox(width: AppSpacing.sm),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      listing.title,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    if (listing.year != null) Text('${listing.year}'),
                    const SizedBox(height: AppSpacing.xs),
                    Text(
                      _price(context),
                      style: Theme.of(context).textTheme.titleSmall,
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.sm),
          Align(
            alignment: AlignmentDirectional.centerStart,
            child: _StatusChip(status: listing.status),
          ),
          if (listing.status == ManagedListingStatus.rejected &&
              listing.rejectionReason?.isNotEmpty == true) ...[
            const SizedBox(height: AppSpacing.sm),
            Text(
              context.l10n.managedListingRejectedReason(
                listing.rejectionReason!,
              ),
              style: TextStyle(color: Theme.of(context).colorScheme.error),
            ),
          ],
          if (onEdit != null)
            Align(
              alignment: AlignmentDirectional.centerEnd,
              child: TextButton.icon(
                onPressed: onEdit,
                icon: const Icon(Icons.edit_outlined),
                label: Text(context.l10n.managedListingEdit),
              ),
            ),
        ],
      ),
    ),
  );

  String _price(BuildContext context) => listing.price == null
      ? context.l10n.catalogPriceOnRequest
      : '${NumberFormat.decimalPattern(context.l10n.localeName).format(listing.price)} ${listing.currency ?? ''}'
            .trim();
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
