import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/managed_listing_status_chip.dart';
import 'package:avtoline_mobile/src/core/media/app_network_image.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/listing_stats.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing.dart';

class ManagedListingCard extends StatelessWidget {
  const ManagedListingCard({
    required this.listing,
    this.onEdit,
    this.onMarkSold,
    this.onDelete,
    this.onBump,
    this.onStats,
    this.onPublish,
    this.onToggleSelected,
    this.selectionMode = false,
    this.selected = false,
    this.busy = false,
    super.key,
  });

  final ManagedListing listing;
  final VoidCallback? onEdit;
  final VoidCallback? onMarkSold;
  final VoidCallback? onDelete;
  final VoidCallback? onBump;

  /// Opens the listing's statistics — dealer listings only (they carry
  /// [ManagedListing.stats30d]).
  final VoidCallback? onStats;

  /// A draft's "add photos and publish" (opens the edit form in publish mode).
  final VoidCallback? onPublish;

  /// Long-press (and, in [selectionMode], tap) toggles bulk selection;
  /// `null` = this listing cannot be bulk-selected.
  final VoidCallback? onToggleSelected;
  final bool selectionMode;
  final bool selected;
  final bool busy;

  @override
  Widget build(BuildContext context) => Card(
    clipBehavior: Clip.antiAlias,
    shape: selected
        ? RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppRadii.md),
            side: const BorderSide(color: AppColors.brand, width: 2),
          )
        : null,
    child: InkWell(
      onLongPress: onToggleSelected,
      onTap: selectionMode ? onToggleSelected : null,
      child: Padding(
      padding: const EdgeInsets.all(AppSpacing.sm),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (selectionMode && onToggleSelected != null)
                Checkbox(
                  key: Key('managedListingSelect-${listing.id}'),
                  value: selected,
                  onChanged: (_) => onToggleSelected!(),
                ),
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
            child: ManagedListingStatusChip(status: listing.status),
          ),
          if (listing.createdByName case final name?) ...[
            const SizedBox(height: AppSpacing.xxs),
            Text(
              context.l10n.teamCreatedBy(name),
              key: Key('managedListingCreatedBy-${listing.id}'),
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ],
          if (listing.status == ManagedListingStatus.draft) ...[
            const SizedBox(height: AppSpacing.xs),
            Text(
              context.l10n.managedListingDraftHint,
              style: Theme.of(context).textTheme.bodySmall,
            ),
            if (onPublish != null && !selectionMode)
              Align(
                alignment: AlignmentDirectional.centerStart,
                child: FilledButton.icon(
                  key: const Key('managedListingPublishDraft'),
                  onPressed: busy ? null : onPublish,
                  icon: const Icon(Icons.add_a_photo_outlined, size: 18),
                  label: Text(context.l10n.managedListingPublishDraft),
                ),
              ),
          ],
          if (listing.stats30d case final stats?) ...[
            const SizedBox(height: AppSpacing.xs),
            _Stats30d(stats: stats, onStats: onStats),
          ],
          if (listing.marketPrice case final market?) ...[
            const SizedBox(height: AppSpacing.xs),
            MarketPriceLine(market: market),
          ],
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
          if (!selectionMode &&
              (onEdit != null ||
                  onMarkSold != null ||
                  onDelete != null ||
                  onBump != null)) ...[
            const SizedBox(height: AppSpacing.xs),
            Wrap(
              alignment: WrapAlignment.end,
              spacing: AppSpacing.xs,
              runSpacing: AppSpacing.xs,
              children: [
                if (onEdit != null)
                  TextButton.icon(
                    onPressed: busy ? null : onEdit,
                    icon: _actionIcon(busy, Icons.edit_outlined),
                    label: Text(context.l10n.managedListingEdit),
                  ),
                if (onBump != null)
                  TextButton.icon(
                    onPressed: busy || !listing.bumpEligible ? null : onBump,
                    icon: _actionIcon(busy, Icons.arrow_upward),
                    label: Text(
                      listing.status == ManagedListingStatus.expired
                          ? context.l10n.managedListingReactivateAction
                          : listing.bumpEligible
                          ? context.l10n.managedListingBumpAction
                          : context.l10n.managedListingBumpAvailableAt(
                              _formatDateTime(listing.nextBumpEligibleAt),
                            ),
                    ),
                  ),
                if (onMarkSold != null)
                  TextButton.icon(
                    onPressed: busy ? null : onMarkSold,
                    icon: _actionIcon(busy, Icons.sell_outlined),
                    label: Text(context.l10n.managedListingMarkSold),
                  ),
                if (onDelete != null)
                  TextButton.icon(
                    onPressed: busy ? null : onDelete,
                    icon: _actionIcon(busy, Icons.delete_outline),
                    label: Text(context.l10n.managedListingDelete),
                  ),
              ],
            ),
          ],
        ],
      ),
    ),
    ),
  );

  String _price(BuildContext context) => listing.price == null
      ? context.l10n.catalogPriceOnRequest
      : '${NumberFormat.decimalPattern(context.l10n.localeName).format(listing.price)} ${listing.currency ?? ''}'
            .trim();
}

/// Last 30 days: views · phone reveals · inquiries, and the way into the
/// listing's statistics — web's `listing-stats30d` line.
class _Stats30d extends StatelessWidget {
  const _Stats30d({required this.stats, this.onStats});

  final ListingStatsTotals stats;
  final VoidCallback? onStats;

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final style = Theme.of(context).textTheme.bodySmall;
    Widget figure(IconData icon, int value, String label) => Semantics(
      label: '$label: $value',
      excludeSemantics: true,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: style?.color),
          const SizedBox(width: 2),
          Text('$value', style: style),
        ],
      ),
    );
    return Wrap(
      key: const Key('managedListingStats30d'),
      crossAxisAlignment: WrapCrossAlignment.center,
      spacing: AppSpacing.sm,
      runSpacing: AppSpacing.xs,
      children: [
        Text('${l10n.dashboardStatsLast30}:', style: style),
        figure(Icons.visibility_outlined, stats.views, l10n.dashboardStatViews),
        figure(Icons.phone_outlined, stats.phoneReveals, l10n.dashboardStatPhoneReveals),
        figure(Icons.chat_bubble_outline, stats.inquiries, l10n.dashboardStatInquiries),
        if (onStats != null)
          TextButton.icon(
            onPressed: onStats,
            icon: const Icon(Icons.bar_chart, size: 16),
            label: Text(l10n.dashboardStatsOpen),
          ),
      ],
    );
  }
}

/// Dealer-only market position chip plus the median it was measured
/// against, written out (no tap-only tooltip) — web's `MarketPriceBadge`.
class MarketPriceLine extends StatelessWidget {
  const MarketPriceLine({super.key, required this.market});

  final ListingMarketPrice market;

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final style = Theme.of(context).textTheme.bodySmall;
    final (label, background, foreground) = switch (market.position) {
      MarketPosition.below => (
        l10n.marketPriceBelow,
        const Color(0xFFECFDF5),
        const Color(0xFF047857),
      ),
      MarketPosition.market => (
        l10n.marketPriceMarket,
        const Color(0xFFF0F9FF),
        const Color(0xFF0369A1),
      ),
      MarketPosition.above => (
        l10n.marketPriceAbove,
        const Color(0xFFFFFBEB),
        const Color(0xFF92400E),
      ),
    };
    final median =
        '${NumberFormat.decimalPattern(l10n.localeName).format(market.median)} '
                '${market.currency ?? ''}'
            .trim();
    return Wrap(
      key: const Key('managedListingMarketPrice'),
      crossAxisAlignment: WrapCrossAlignment.center,
      spacing: AppSpacing.sm,
      runSpacing: AppSpacing.xs,
      children: [
        DecoratedBox(
          decoration: BoxDecoration(
            color: background,
            borderRadius: BorderRadius.circular(999),
          ),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
            child: Text(
              label,
              style: style?.copyWith(
                color: foreground,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ),
        Text(l10n.marketPriceMedian(market.comparableCount, median), style: style),
      ],
    );
  }
}

// Deterministic dd.MM.yyyy HH:mm — matches web's formatDateTime, never the
// device locale's calendar/clock format.
String _formatDateTime(DateTime value) {
  final local = value.toLocal();
  return '${_pad2(local.day)}.${_pad2(local.month)}.${local.year} '
      '${_pad2(local.hour)}:${_pad2(local.minute)}';
}

String _pad2(int value) => value.toString().padLeft(2, '0');

// `busy` is shared across every action on a card (see managed_listings_screen.dart's
// `controller.actionListingId == listing.id`) — there's no per-button in-flight state, so
// every button shows the spinner together while any one of them is running. Only Delete used
// to do this; Edit/Bump/Mark-sold just went inert (onPressed: null) with no visible feedback,
// which read as a dead tap on a slow connection.
Widget _actionIcon(bool busy, IconData icon) => busy
    ? const SizedBox.square(
        dimension: 18,
        child: CircularProgressIndicator(strokeWidth: 2),
      )
    : Icon(icon);
