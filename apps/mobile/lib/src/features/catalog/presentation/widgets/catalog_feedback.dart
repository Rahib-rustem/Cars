import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/shimmer_box.dart';

class CatalogMessage extends StatelessWidget {
  const CatalogMessage({
    required this.icon,
    required this.title,
    required this.actionLabel,
    required this.onAction,
    this.description,
    super.key,
  });

  final IconData icon;
  final String title;
  final String? description;
  final String actionLabel;
  final VoidCallback onAction;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(AppSpacing.lg),
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 420),
          child: Column(
            children: [
              Icon(
                icon,
                size: 56,
                color: Theme.of(context).colorScheme.primary,
              ),
              const SizedBox(height: AppSpacing.md),
              Text(
                title,
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.titleLarge,
              ),
              if (description != null) ...[
                const SizedBox(height: AppSpacing.xs),
                Text(description!, textAlign: TextAlign.center),
              ],
              const SizedBox(height: AppSpacing.lg),
              FilledButton(onPressed: onAction, child: Text(actionLabel)),
            ],
          ),
        ),
      ),
    );
  }
}

class CatalogPartialFailureBanner extends StatelessWidget {
  const CatalogPartialFailureBanner({required this.onRetry, super.key});

  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return MaterialBanner(
      content: Text(context.l10n.catalogPartialError),
      leading: const Icon(Icons.sync_problem),
      actions: [
        TextButton(onPressed: onRetry, child: Text(context.l10n.catalogRetry)),
      ],
    );
  }
}

class CatalogSkeleton extends StatelessWidget {
  const CatalogSkeleton({super.key});

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: LayoutBuilder(
      builder: (context, constraints) {
        final width = constraints.maxWidth;
        final columns = width >= 1000
            ? 4
            : width >= 700
            ? 3
            : 2;
        return GridView.builder(
          padding: const EdgeInsets.all(AppSpacing.md),
          itemCount: columns * 3,
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: columns,
            mainAxisSpacing: AppSpacing.md,
            crossAxisSpacing: AppSpacing.md,
            mainAxisExtent: width >= 700 ? 278 : 248,
          ),
          itemBuilder: (context, index) => const CatalogSkeletonCard(),
        );
      },
    ),
  );
}

/// Mirrors [CatalogListingCard]'s own layout — a photo area on top, then a
/// price line, a title line, a metadata line and a location line — instead
/// of a single flat rounded rectangle that read as an empty placeholder box
/// rather than "a car card is coming".
class CatalogSkeletonCard extends StatelessWidget {
  const CatalogSkeletonCard({super.key});

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: BoxDecoration(
      color: Theme.of(context).colorScheme.surface,
      borderRadius: BorderRadius.circular(AppRadii.md),
      border: Border.all(color: Theme.of(context).colorScheme.outlineVariant),
      boxShadow: AppShadows.card,
    ),
    child: ClipRRect(
      borderRadius: BorderRadius.circular(AppRadii.md),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const AspectRatio(aspectRatio: 4 / 3, child: ShimmerBox()),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(
                AppSpacing.sm,
                AppSpacing.xs,
                AppSpacing.sm,
                AppSpacing.sm,
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  const ShimmerBox(height: 18, width: 90),
                  const SizedBox(height: AppSpacing.xxs),
                  const ShimmerBox(height: 14, width: 130),
                  const SizedBox(height: AppSpacing.xxs),
                  const ShimmerBox(height: 12, width: 80),
                  const Spacer(),
                  const ShimmerBox(height: 11, width: 60),
                ],
              ),
            ),
          ),
        ],
      ),
    ),
  );
}

/// A row of card-shaped placeholders, not a bare spinner — the next page
/// is already fetching by the time this appears (triggered by scroll
/// position well before the user reaches the bottom), so it should look
/// like more cards are simply on the way in. Shared by the catalog grid
/// and the favorites list, which both paginate the same way.
class CatalogLoadMoreSkeleton extends StatelessWidget {
  const CatalogLoadMoreSkeleton({super.key});

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(
      left: AppSpacing.md,
      right: AppSpacing.md,
      bottom: AppSpacing.md,
    ),
    child: ExcludeSemantics(
      child: LayoutBuilder(
        builder: (context, constraints) {
          final width = constraints.maxWidth;
          final columns = width >= 1000
              ? 4
              : width >= 700
              ? 3
              : 2;
          final height = width >= 700 ? 270.0 : 238.0;
          final cardWidth = (width - AppSpacing.md * (columns - 1)) / columns;
          return Wrap(
            spacing: AppSpacing.md,
            runSpacing: AppSpacing.md,
            children: [
              for (var i = 0; i < columns; i++)
                SizedBox(
                  width: cardWidth,
                  height: height,
                  child: const CatalogSkeletonCard(),
                ),
            ],
          );
        },
      ),
    ),
  );
}

/// Mirrors [CatalogDetailScreen]'s real layout (gallery, title/price,
/// contact actions, specs grid, description) so the loading state doesn't
/// flash the unrelated catalog grid skeleton while a single listing loads.
class CatalogDetailSkeleton extends StatelessWidget {
  const CatalogDetailSkeleton({super.key});

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: SingleChildScrollView(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Edge-to-edge and at the real gallery's 4:3 ratio — the real
          // photo (CatalogMediaGallery) breaks out of the content padding
          // to span the full screen width, so a padded/16:10 placeholder
          // here read narrower than the photo it stands in for and jumped
          // wider once it loaded (istifadəçi, 2026-09-18).
          const AspectRatio(aspectRatio: 4 / 3, child: ShimmerBox()),
          Padding(
            padding: const EdgeInsets.all(AppSpacing.md),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const SizedBox(height: AppSpacing.lg),
                const ShimmerBox(height: 24, width: 220),
                const SizedBox(height: AppSpacing.xs),
                const ShimmerBox(height: 20, width: 140),
                const SizedBox(height: AppSpacing.lg),
                Row(
                  children: const [
                    Expanded(child: ShimmerBox(height: 44)),
                    SizedBox(width: AppSpacing.sm),
                    Expanded(child: ShimmerBox(height: 44)),
                  ],
                ),
                const SizedBox(height: AppSpacing.sm),
                const ShimmerBox(height: 44),
                const SizedBox(height: AppSpacing.lg),
                Wrap(
                  spacing: AppSpacing.sm,
                  runSpacing: AppSpacing.sm,
                  children: List.generate(
                    6,
                    (_) => const SizedBox(
                      width: 150,
                      child: ShimmerBox(height: 56),
                    ),
                  ),
                ),
                const SizedBox(height: AppSpacing.lg),
                const ShimmerBox(height: 16),
                const SizedBox(height: AppSpacing.xs),
                const ShimmerBox(height: 16),
                const SizedBox(height: AppSpacing.xs),
                const ShimmerBox(height: 16, width: 200),
              ],
            ),
          ),
        ],
      ),
    ),
  );
}
