import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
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
      return const Center(child: CircularProgressIndicator());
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
            onEdit: () async {
              await EditListingRoute(listingId: listing.id).push<void>(context);
              await controller.load();
            },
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
}
