import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/shimmer_box.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_providers.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/managed_listings_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/managed_listing_card.dart';

class ManagedListingsScreen extends ConsumerWidget {
  const ManagedListingsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final controller = ref.watch(managedListingsControllerProvider);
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
          child: _body(context, controller),
        ),
      ),
    );
  }

  Widget _body(BuildContext context, ManagedListingsController controller) {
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
          return Padding(
            padding: const EdgeInsets.only(bottom: AppSpacing.sm),
            child: Text(
              context.l10n.managedListingsCount(controller.totalItems),
            ),
          );
        }
        if (index <= controller.items.length) {
          final listing = controller.items[index - 1];
          return ManagedListingCard(
            listing: listing,
            busy: controller.actionListingId == listing.id,
            onEdit: () async {
              await EditListingRoute(listingId: listing.id).push<void>(context);
              await controller.load();
            },
            onMarkSold: listing.status == ManagedListingStatus.active
                ? () => _markSold(context, controller, listing.id)
                : null,
            onDelete: () => _delete(context, controller, listing.id),
            onStats: listing.stats30d == null
                ? null
                : () => ListingStatsRoute(listingId: listing.id).push<void>(context),
            onBump: listing.status == ManagedListingStatus.active
                ? () => _bump(context, controller, listing.id)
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

  Future<void> _bump(
    BuildContext context,
    ManagedListingsController controller,
    int listingId,
  ) async {
    final succeeded = await controller.bump(listingId);
    if (!context.mounted) return;
    if (succeeded) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(context.l10n.managedListingBumpSuccess)),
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
