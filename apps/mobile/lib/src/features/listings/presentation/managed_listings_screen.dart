import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/shimmer_box.dart';
import 'package:avtoline_mobile/src/features/listings/domain/bulk_listing.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_providers.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/managed_listings_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/managed_listing_card.dart';
import 'package:avtoline_mobile/src/features/team/domain/team_models.dart';
import 'package:avtoline_mobile/src/features/team/presentation/team_providers.dart';

class ManagedListingsScreen extends ConsumerWidget {
  const ManagedListingsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final controller = ref.watch(managedListingsControllerProvider);
    final staff = ref.watch(myTeamRoleProvider).value == TeamRole.staff;
    if (controller.selecting) {
      return Scaffold(
        appBar: AppBar(
          leading: IconButton(
            onPressed: controller.clearSelection,
            icon: const Icon(Icons.close),
            tooltip: context.l10n.bulkCancel,
          ),
          title: Text(context.l10n.bulkSelected(controller.selected.length)),
        ),
        body: SafeArea(child: _body(context, controller, staff: staff)),
        bottomNavigationBar: _BulkBar(controller: controller),
      );
    }
    return Scaffold(
      appBar: AppBar(
        title: Text(context.l10n.managedListingsTitle),
        actions: [
          IconButton(
            onPressed: () async {
              await const CreateListingRoute().push<void>(context);
              await controller.load();
            },
            icon: const Icon(Icons.add),
            tooltip: context.l10n.listingCreateTitle,
          ),
        ],
      ),
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: controller.load,
          child: _body(context, controller, staff: staff),
        ),
      ),
    );
  }

  Widget _body(BuildContext context, ManagedListingsController controller, {bool staff = false}) {
    if (controller.loading && controller.items.isEmpty) {
      return const _ManagedListingsSkeleton();
    }
    if (controller.failure != null && controller.items.isEmpty) {
      return ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(AppSpacing.lg),
        children: [
          Text(context.l10n.managedListingsLoadError),
          const SizedBox(height: AppSpacing.sm),
          OutlinedButton(
            onPressed: controller.load,
            child: Text(context.l10n.catalogRetry),
          ),
        ],
      );
    }
    if (controller.items.isEmpty) {
      return ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(AppSpacing.lg),
        children: [Text(context.l10n.managedListingsEmpty)],
      );
    }
    return ListView.builder(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.all(AppSpacing.md),
      itemCount: controller.items.length + 2,
      itemBuilder: (context, index) {
        if (index == 0) {
          final dealer = controller.items.any((l) => l.stats30d != null);
          return Padding(
            padding: const EdgeInsets.only(bottom: AppSpacing.sm),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(context.l10n.managedListingsCount(controller.totalItems)),
                if (dealer)
                  Padding(
                    padding: const EdgeInsets.only(top: AppSpacing.xs),
                    child: Text(
                      context.l10n.managedListingsImportHint,
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ),
              ],
            ),
          );
        }
        if (index <= controller.items.length) {
          final listing = controller.items[index - 1];
          // Dealer listings (they carry stats) can be long-pressed into bulk selection —
          // not by a salon's STAFF (no bulk tools, no delete; the server refuses them too).
          final selectable = listing.stats30d != null && !staff;
          return ManagedListingCard(
            listing: listing,
            busy: controller.actionListingId == listing.id,
            selectionMode: controller.selecting,
            selected: controller.selected.contains(listing.id),
            onToggleSelected: selectable
                ? () => controller.toggleSelected(listing.id)
                : null,
            onPublish: listing.status == ManagedListingStatus.draft
                ? () async {
                    await EditListingRoute(
                      listingId: listing.id,
                      publish: true,
                    ).push<void>(context);
                    await controller.load();
                  }
                : null,
            onEdit: () async {
              await EditListingRoute(listingId: listing.id).push<void>(context);
              await controller.load();
            },
            // Live or expired — the same rule as web and the backend.
            onMarkSold: _liveOrExpired(listing)
                ? () => _markSold(context, controller, listing.id)
                : null,
            onDelete: staff ? null : () => _delete(context, controller, listing.id),
            onStats: listing.stats30d == null
                ? null
                : () => ListingStatsRoute(listingId: listing.id).push<void>(context),
            onBump: _liveOrExpired(listing)
                ? () => _bump(context, controller, listing.id, listing.status)
                : null,
          );
        }
        if (controller.partialFailure) {
          return OutlinedButton(
            onPressed: controller.loadMore,
            child: Text(context.l10n.catalogRetry),
          );
        }
        if (!controller.hasNextPage) return const SizedBox.shrink();
        return OutlinedButton(
          onPressed: controller.loadingMore ? null : controller.loadMore,
          child: controller.loadingMore
              ? const SizedBox.square(
                  dimension: 20,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : Text(context.l10n.managedListingsLoadMore),
        );
      },
    );
  }

  Future<void> _markSold(
    BuildContext context,
    ManagedListingsController controller,
    int listingId,
  ) async {
    final confirmed = await _confirm(
      context,
      title: context.l10n.managedListingSoldConfirmTitle,
      body: context.l10n.managedListingSoldConfirmBody,
      action: context.l10n.managedListingMarkSold,
    );
    if (!confirmed) return;
    final succeeded = await controller.markSold(listingId);
    if (!succeeded && context.mounted) _showActionError(context);
  }

  Future<void> _delete(
    BuildContext context,
    ManagedListingsController controller,
    int listingId,
  ) async {
    final confirmed = await _confirm(
      context,
      title: context.l10n.managedListingDeleteConfirmTitle,
      body: context.l10n.managedListingDeleteConfirmBody,
      action: context.l10n.managedListingDelete,
      destructive: true,
    );
    if (!confirmed) return;
    final succeeded = await controller.delete(listingId);
    if (!succeeded && context.mounted) _showActionError(context);
  }

  static bool _liveOrExpired(ManagedListing listing) =>
      listing.status == ManagedListingStatus.active ||
      listing.status == ManagedListingStatus.expired;

  Future<void> _bump(
    BuildContext context,
    ManagedListingsController controller,
    int listingId,
    ManagedListingStatus status,
  ) async {
    final succeeded = await controller.bump(listingId);
    if (!context.mounted) return;
    if (succeeded) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            status == ManagedListingStatus.expired
                ? context.l10n.managedListingReactivateSuccess
                : context.l10n.managedListingBumpSuccess,
          ),
        ),
      );
    } else {
      _showActionError(context);
    }
  }

  Future<bool> _confirm(
    BuildContext context, {
    required String title,
    required String body,
    required String action,
    bool destructive = false,
  }) async =>
      await showDialog<bool>(
        context: context,
        builder: (dialogContext) => AlertDialog(
          title: Text(title),
          content: Text(body),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogContext, false),
              child: Text(context.l10n.managedListingCancel),
            ),
            FilledButton(
              style: destructive
                  ? FilledButton.styleFrom(
                      backgroundColor: Theme.of(context).colorScheme.error,
                    )
                  : null,
              onPressed: () => Navigator.pop(dialogContext, true),
              child: Text(action),
            ),
          ],
        ),
      ) ??
      false;

  void _showActionError(BuildContext context) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(context.l10n.managedListingActionError)),
    );
  }
}

/// Mirrors ManagedListingCard's own shape (an 88px thumbnail + a few text
/// lines in a Card) instead of a bare spinner floating in an empty page.
class _ManagedListingsSkeleton extends StatelessWidget {
  const _ManagedListingsSkeleton();

  static const _rows = 4;

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: ListView.builder(
      padding: const EdgeInsets.all(AppSpacing.md),
      itemCount: _rows,
      itemBuilder: (context, index) => Card(
        clipBehavior: Clip.antiAlias,
        margin: const EdgeInsets.only(bottom: AppSpacing.sm),
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.sm),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const ShimmerBox(
                width: 88,
                height: 88,
                borderRadius: AppRadii.sm,
              ),
              const SizedBox(width: AppSpacing.sm),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: const [
                    ShimmerBox(height: 16, width: 180),
                    SizedBox(height: AppSpacing.xs),
                    ShimmerBox(height: 14, width: 120),
                    SizedBox(height: AppSpacing.xs),
                    ShimmerBox(height: 14, width: 90),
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

/// Bulk actions for the selection — web's sticky bulk bar.
class _BulkBar extends StatelessWidget {
  const _BulkBar({required this.controller});

  final ManagedListingsController controller;

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final busy = controller.bulkBusy;
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.sm),
        child: Wrap(
          key: const Key('bulkBar'),
          alignment: WrapAlignment.center,
          spacing: AppSpacing.xs,
          runSpacing: AppSpacing.xs,
          children: [
            OutlinedButton(
              onPressed: busy ? null : () => _run(context, BulkListingAction.markSold),
              child: Text(l10n.bulkMarkSold),
            ),
            OutlinedButton(
              onPressed: busy ? null : () => _run(context, BulkListingAction.bump),
              child: Text(l10n.bulkBump),
            ),
            OutlinedButton(
              onPressed: busy ? null : () => _changePrice(context),
              child: Text(l10n.bulkChangePrice),
            ),
            FilledButton(
              style: FilledButton.styleFrom(backgroundColor: AppColors.danger),
              onPressed: busy ? null : () => _delete(context),
              child: Text(l10n.bulkDelete),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _delete(BuildContext context) async {
    final l10n = context.l10n;
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        content: Text(l10n.bulkDeleteConfirm(controller.selected.length)),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: Text(l10n.bulkCancel),
          ),
          FilledButton(
            onPressed: () => Navigator.of(context).pop(true),
            child: Text(l10n.bulkDelete),
          ),
        ],
      ),
    );
    if (ok == true && context.mounted) await _run(context, BulkListingAction.delete);
  }

  Future<void> _changePrice(BuildContext context) async {
    final change = await showModalBottomSheet<BulkPriceChange>(
      context: context,
      isScrollControlled: true,
      builder: (_) => BulkPriceSheet(listings: controller.selectedListings),
    );
    if (change != null && context.mounted) {
      await _run(context, BulkListingAction.changePrice, price: change);
    }
  }

  Future<void> _run(
    BuildContext context,
    BulkListingAction action, {
    BulkPriceChange? price,
  }) async {
    final l10n = context.l10n;
    final titles = {
      for (final l in controller.selectedListings)
        l.id: [l.title, if (l.year != null) '${l.year}'].join(' '),
    };
    final outcome = await controller.bulk(action, price: price);
    if (!context.mounted) return;
    if (outcome == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(l10n.managedListingActionError)),
      );
      return;
    }
    if (outcome.okCount > 0) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(l10n.bulkDone(outcome.okCount))),
      );
    }
    if (outcome.failures.isNotEmpty) {
      await showDialog<void>(
        context: context,
        builder: (context) => AlertDialog(
          title: Text(l10n.bulkFailedTitle),
          content: Column(
            key: const Key('bulkFailures'),
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              for (final f in outcome.failures)
                Text(l10n.bulkFailedItem(
                  titles[f.listingId] ?? '#${f.listingId}',
                  bulkReason(context, f.code),
                )),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(context).pop(),
              child: const Text('OK'),
            ),
          ],
        ),
      );
    }
  }
}

/// A backend bulk error code in the user's language; unknown codes are shown
/// as they are (never hidden behind a generic text).
String bulkReason(BuildContext context, String code) => switch (code) {
  'listing.bulk_not_applicable' => context.l10n.bulkReasonNotApplicable,
  'listing.bulk_price_invalid' => context.l10n.bulkReasonPriceInvalid,
  'listing.bump_not_eligible' => context.l10n.bulkReasonBumpCooldown,
  'listing.not_owned' => context.l10n.bulkReasonNotOwned,
  _ => code,
};

/// Bulk "change price": percent or amount, old → new for each listing.
class BulkPriceSheet extends StatefulWidget {
  const BulkPriceSheet({required this.listings, super.key});

  final List<ManagedListing> listings;

  @override
  State<BulkPriceSheet> createState() => _BulkPriceSheetState();
}

class _BulkPriceSheetState extends State<BulkPriceSheet> {
  BulkPriceMode _mode = BulkPriceMode.percent;
  final _value = TextEditingController();

  @override
  void dispose() {
    _value.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final parsed = num.tryParse(_value.text.replaceAll(',', '.'));
    final change = parsed == null || parsed == 0
        ? null
        : BulkPriceChange(mode: _mode, value: parsed);
    final belowZero = change != null &&
        widget.listings.any((l) => l.price != null && change.apply(l.price!) <= 0);
    final anyLive = widget.listings.any((l) => l.status != ManagedListingStatus.draft);
    return Padding(
      padding: EdgeInsets.only(
        left: AppSpacing.lg,
        right: AppSpacing.lg,
        top: AppSpacing.lg,
        bottom: MediaQuery.viewInsetsOf(context).bottom + AppSpacing.lg,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(l10n.bulkPriceTitle, style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: AppSpacing.sm),
          SegmentedButton<BulkPriceMode>(
            showSelectedIcon: false,
            segments: [
              ButtonSegment(value: BulkPriceMode.percent, label: Text(l10n.bulkPricePercent)),
              ButtonSegment(value: BulkPriceMode.amount, label: Text(l10n.bulkPriceAmount)),
            ],
            selected: {_mode},
            onSelectionChanged: (s) => setState(() => _mode = s.first),
          ),
          const SizedBox(height: AppSpacing.sm),
          TextField(
            key: const Key('bulkPriceValue'),
            controller: _value,
            keyboardType: const TextInputType.numberWithOptions(signed: true, decimal: true),
            decoration: InputDecoration(
              labelText: l10n.bulkPriceValue,
              helperText: l10n.bulkPriceHint,
            ),
            onChanged: (_) => setState(() {}),
          ),
          if (anyLive) ...[
            const SizedBox(height: AppSpacing.sm),
            Text(l10n.bulkPriceReview, style: Theme.of(context).textTheme.bodySmall),
          ],
          if (belowZero) ...[
            const SizedBox(height: AppSpacing.sm),
            Text(
              l10n.bulkPriceBelowZero,
              style: TextStyle(color: Theme.of(context).colorScheme.error),
            ),
          ],
          const SizedBox(height: AppSpacing.sm),
          for (final l in widget.listings)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 2),
              child: Row(
                children: [
                  Expanded(child: Text(l.title, overflow: TextOverflow.ellipsis)),
                  Text(
                    change == null || l.price == null
                        ? '${l.price ?? ''} ${l.currency ?? ''}'
                        : '${l.price} → ${change.apply(l.price!)} ${l.currency ?? ''}',
                  ),
                ],
              ),
            ),
          const SizedBox(height: AppSpacing.md),
          FilledButton(
            onPressed: change == null || belowZero
                ? null
                : () => Navigator.of(context).pop(change),
            child: Text(l10n.bulkApply),
          ),
        ],
      ),
    );
  }
}

