import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/shimmer_box.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/media/app_network_image.dart';
import 'package:avtoline_mobile/src/core/platform/phone_dialer.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_feedback.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_listing_card.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_make.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_profile.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/dealer_detail_controller.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/dealer_listings_controller.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/dealer_providers.dart';

class DealerDetailScreen extends ConsumerStatefulWidget {
  const DealerDetailScreen({required this.slug, super.key});

  final String slug;

  @override
  ConsumerState<DealerDetailScreen> createState() => _DealerDetailScreenState();
}

class _DealerDetailScreenState extends ConsumerState<DealerDetailScreen> {
  late final DealerDetailController _controller;
  DealerListingsController? _listingsController;
  final _scrollController = ScrollController();

  static const _loadMoreThreshold = 600.0;

  @override
  void initState() {
    super.initState();
    _controller = DealerDetailController(
      ref.read(dealerRepositoryProvider),
      widget.slug,
    )..addListener(_refresh);
    _scrollController.addListener(_maybeLoadMore);
    Future<void>.microtask(_controller.load);
  }

  @override
  void dispose() {
    _scrollController
      ..removeListener(_maybeLoadMore)
      ..dispose();
    _controller
      ..removeListener(_refresh)
      ..dispose();
    _listingsController?.removeListener(_refresh);
    _listingsController?.dispose();
    super.dispose();
  }

  void _refresh() {
    if (!mounted) return;
    // Only knowable once the profile itself has loaded — the listings
    // grid is a second, independent fetch keyed by the dealer's id.
    final profile = _controller.profile;
    if (profile != null && _listingsController == null) {
      _listingsController = DealerListingsController(
        ref.read(dealerRepositoryProvider),
        profile.id,
      )..addListener(_refresh);
      Future<void>.microtask(_listingsController!.load);
    }
    setState(() {});
  }

  void _maybeLoadMore() {
    if (!_scrollController.hasClients) return;
    final position = _scrollController.position;
    if (position.pixels >= position.maxScrollExtent - _loadMoreThreshold) {
      _listingsController?.loadMore();
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      extendBodyBehindAppBar: true,
      appBar: AppBar(
        toolbarHeight: 44,
        backgroundColor: Colors.transparent,
        surfaceTintColor: Colors.transparent,
        shadowColor: Colors.transparent,
        elevation: 0,
        leadingWidth: 52,
        leading: Padding(
          padding: const EdgeInsets.only(left: AppSpacing.sm),
          child: _DealerBackButton(
            onPressed: () => Navigator.maybePop(context),
          ),
        ),
      ),
      body: SafeArea(top: false, child: _body()),
    );
  }

  Widget _body() {
    if (_controller.loading) return const _DealerDetailSkeleton();
    if (_controller.failure case final failure?) {
      return CatalogMessage(
        icon: failure is NetworkFailure ? Icons.wifi_off : Icons.error_outline,
        title: failure is NetworkFailure
            ? context.l10n.catalogOfflineTitle
            : context.l10n.catalogErrorTitle,
        actionLabel: context.l10n.catalogRetry,
        onAction: _controller.load,
      );
    }
    final profile = _controller.profile;
    if (profile == null) return const SizedBox.shrink();
    return CustomScrollView(
      controller: _scrollController,
      slivers: [
        SliverToBoxAdapter(
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(
                maxWidth: AppSizes.contentMaxWidth,
              ),
              child: _DealerContent(
                profile: profile,
                phoneDialer: ref.read(phoneDialerProvider),
              ),
            ),
          ),
        ),
        ..._listingsSlivers(context),
      ],
    );
  }

  List<Widget> _listingsSlivers(BuildContext context) {
    final listings = _listingsController;
    if (listings == null || (listings.loading && listings.page == null)) {
      return [const SliverToBoxAdapter(child: _DealerListingsSkeleton())];
    }
    if (listings.failure case final failure? when listings.page == null) {
      return [
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.all(AppSpacing.md),
            child: _InfoRow(
              icon: failure is NetworkFailure
                  ? Icons.wifi_off
                  : Icons.error_outline,
              text: context.l10n.dealerListingsLoadError,
            ),
          ),
        ),
      ];
    }
    final items = listings.page?.items ?? const [];
    if (items.isEmpty) {
      return [
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(
            AppSpacing.md,
            0,
            AppSpacing.md,
            AppSpacing.lg,
          ),
          sliver: SliverToBoxAdapter(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  context.l10n.dealerListingsSectionTitle,
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                // A brand that sold out meanwhile: keep the way back to "All".
                if (listings.selectedMake != null && listings.makes.isNotEmpty)
                  DealerMakeChips(
                    makes: listings.makes,
                    selected: listings.selectedMake,
                    onSelected: listings.selectMake,
                  ),
                const SizedBox(height: AppSpacing.sm),
                _DealerListingsEmpty(message: context.l10n.dealerNoListings),
              ],
            ),
          ),
        ),
      ];
    }
    return [
      SliverPadding(
        padding: const EdgeInsets.symmetric(horizontal: AppSpacing.md),
        sliver: SliverToBoxAdapter(
          child: Text(
            context.l10n.dealerListingsSectionTitle,
            style: Theme.of(context).textTheme.titleMedium,
          ),
        ),
      ),
      if (listings.makes.length > 1)
        SliverToBoxAdapter(
          child: DealerMakeChips(
            makes: listings.makes,
            selected: listings.selectedMake,
            onSelected: listings.selectMake,
          ),
        ),
      SliverPadding(
        padding: const EdgeInsets.all(AppSpacing.md),
        sliver: SliverLayoutBuilder(
          builder: (context, constraints) {
            final width = constraints.crossAxisExtent;
            final columns = width >= 1000
                ? 4
                : width >= 700
                ? 3
                : 2;
            final cellWidth = (width - AppSpacing.md * (columns - 1)) / columns;
            return SliverGrid.builder(
              itemCount: items.length,
              gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: columns,
                mainAxisSpacing: AppSpacing.md,
                crossAxisSpacing: AppSpacing.md,
                mainAxisExtent: catalogListingCardHeight(cellWidth),
              ),
              itemBuilder: (context, index) => CatalogListingCard(
                listing: items[index],
                onTap: () => CatalogDetailRoute(
                  listingId: items[index].id,
                ).push(context),
              ),
            );
          },
        ),
      ),
      if (listings.loadingMore)
        const SliverToBoxAdapter(child: CatalogLoadMoreSkeleton()),
    ];
  }
}

class _DealerBackButton extends StatelessWidget {
  const _DealerBackButton({required this.onPressed});

  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) => SizedBox.square(
    dimension: 38,
    child: Center(
      child: Material(
        color: Theme.of(context).colorScheme.surface.withValues(alpha: 0.94),
        elevation: 1.5,
        shadowColor: Colors.black26,
        shape: const CircleBorder(),
        clipBehavior: Clip.antiAlias,
        child: SizedBox.square(
          dimension: 32,
          child: IconButton(
            tooltip: MaterialLocalizations.of(context).backButtonTooltip,
            onPressed: onPressed,
            iconSize: 16,
            padding: EdgeInsets.zero,
            constraints: const BoxConstraints(),
            icon: const Icon(Icons.arrow_back_ios_new_rounded),
          ),
        ),
      ),
    ),
  );
}

class _DealerListingsEmpty extends StatelessWidget {
  const _DealerListingsEmpty({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return DecoratedBox(
      decoration: BoxDecoration(
        color: colors.surfaceContainerLow,
        borderRadius: BorderRadius.circular(AppRadii.lg),
        border: Border.all(
          color: colors.outlineVariant.withValues(alpha: 0.65),
        ),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.md,
          vertical: AppSpacing.lg,
        ),
        child: Row(
          children: [
            Icon(
              Icons.inventory_2_outlined,
              size: 28,
              color: colors.onSurfaceVariant,
            ),
            const SizedBox(width: AppSpacing.sm),
            Expanded(
              child: Text(
                message,
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: colors.onSurfaceVariant,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _DealerContent extends StatelessWidget {
  const _DealerContent({required this.profile, required this.phoneDialer});

  final DealerProfile profile;
  final PhoneDialer phoneDialer;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        AspectRatio(
          aspectRatio: 16 / 9,
          child: _DealerCoverImage(url: profile.coverPhotoUrl),
        ),
        Padding(
          padding: const EdgeInsets.all(AppSpacing.md),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(AppRadii.sm),
                    child: SizedBox(
                      width: 56,
                      height: 56,
                      child: profile.logoUrl == null
                          ? ColoredBox(
                              color: colors.surfaceContainerHighest,
                              child: Icon(
                                Icons.storefront_outlined,
                                color: colors.onSurfaceVariant,
                              ),
                            )
                          : AppNetworkImage(
                              url: profile.logoUrl,
                              memoryWidth: 112,
                            ),
                    ),
                  ),
                  const SizedBox(width: AppSpacing.sm),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Flexible(
                              child: Text(
                                profile.companyName,
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: Theme.of(context).textTheme.titleMedium
                                    ?.copyWith(fontWeight: FontWeight.w700),
                              ),
                            ),
                            if (profile.officialRepresentative) ...[
                              const SizedBox(width: AppSpacing.xs),
                              Tooltip(
                                message: context.l10n.detailOfficialDistributor,
                                child: Icon(
                                  Icons.verified,
                                  color: colors.primary,
                                ),
                              ),
                            ],
                          ],
                        ),
                        if (profile.officialRepresentative)
                          Text(
                            context.l10n.detailOfficialDistributor,
                            style: Theme.of(context).textTheme.labelMedium
                                ?.copyWith(color: colors.onSurfaceVariant),
                          ),
                        Text(
                          context.l10n.dealerListingsCount(
                            profile.activeListingCount,
                          ),
                          style: Theme.of(context).textTheme.bodySmall
                              ?.copyWith(color: colors.onSurfaceVariant),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              if ((!profile.officialRepresentative &&
                      (profile.tagline?.trim().isNotEmpty ?? false)) ||
                  (profile.description?.trim().isNotEmpty ?? false)) ...[
                const SizedBox(height: AppSpacing.md),
                if (!profile.officialRepresentative &&
                    (profile.tagline?.trim().isNotEmpty ?? false))
                  Text(
                    profile.tagline!.trim(),
                    style: Theme.of(context).textTheme.titleSmall?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                if (profile.description?.trim().isNotEmpty ?? false)
                  Padding(
                    padding: EdgeInsets.only(
                      top: profile.tagline?.trim().isNotEmpty ?? false
                          ? AppSpacing.xs
                          : 0,
                    ),
                    child: Text(profile.description!.trim()),
                  ),
              ],
              ...[
                if (profile.address?.trim().isNotEmpty ??
                    false || (profile.city?.trim().isNotEmpty ?? false)) ...[
                  const SizedBox(height: AppSpacing.md),
                  _InfoRow(
                    icon: Icons.location_on_outlined,
                    text: [
                      profile.address,
                      profile.city,
                    ].where((v) => v?.trim().isNotEmpty ?? false).join(', '),
                  ),
                ],
                if (profile.workingHours?.trim().isNotEmpty ?? false) ...[
                  const SizedBox(height: AppSpacing.xs),
                  _InfoRow(
                    icon: Icons.access_time,
                    text: profile.workingHours!.trim(),
                  ),
                ],
              ],
              if (profile.phone?.trim().isNotEmpty ?? false) ...[
                const SizedBox(height: AppSpacing.md),
                SizedBox(
                  width: double.infinity,
                  child: FilledButton.icon(
                    onPressed: () => phoneDialer.call(profile.phone!),
                    icon: const Icon(Icons.phone_outlined),
                    label: Text(context.l10n.detailCall),
                  ),
                ),
              ],
              const SizedBox(height: AppSpacing.lg),
            ],
          ),
        ),
      ],
    );
  }
}

class _DealerCoverImage extends StatelessWidget {
  const _DealerCoverImage({required this.url});

  final String? url;

  @override
  Widget build(BuildContext context) {
    final hasImage = url?.trim().isNotEmpty ?? false;
    if (!hasImage) {
      return ColoredBox(
        color: Theme.of(context).colorScheme.surfaceContainerHighest,
        child: const Center(child: Icon(Icons.storefront_outlined, size: 40)),
      );
    }

    return ClipRect(
      child: Stack(
        fit: StackFit.expand,
        children: [
          ImageFiltered(
            imageFilter: ui.ImageFilter.blur(sigmaX: 16, sigmaY: 16),
            child: Transform.scale(
              scale: 1.08,
              child: AppNetworkImage(url: url, fit: BoxFit.cover),
            ),
          ),
          ColoredBox(color: Colors.black.withValues(alpha: 0.06)),
          AppNetworkImage(url: url, fit: BoxFit.contain),
        ],
      ),
    );
  }
}

class _InfoRow extends StatelessWidget {
  const _InfoRow({required this.icon, required this.text});

  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) => Row(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Icon(
        icon,
        size: 18,
        color: Theme.of(context).colorScheme.onSurfaceVariant,
      ),
      const SizedBox(width: AppSpacing.xs),
      Expanded(child: Text(text)),
    ],
  );
}

class _DealerDetailSkeleton extends StatelessWidget {
  const _DealerDetailSkeleton();

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: SingleChildScrollView(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const AspectRatio(aspectRatio: 16 / 9, child: ShimmerBox()),
          Padding(
            padding: const EdgeInsets.all(AppSpacing.md),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: const [
                ShimmerBox(height: 24, width: 200),
                SizedBox(height: AppSpacing.sm),
                ShimmerBox(height: 16, width: 260),
                SizedBox(height: AppSpacing.sm),
                ShimmerBox(height: 16, width: 220),
              ],
            ),
          ),
        ],
      ),
    ),
  );
}

/// A 2-column row of card-shaped placeholders for the listings grid,
/// shown while the dealer's own cars are loading — a separate, later
/// fetch from the profile itself, so it gets its own skeleton rather than
/// blocking the whole page behind [_DealerDetailSkeleton].
class _DealerListingsSkeleton extends StatelessWidget {
  const _DealerListingsSkeleton();

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: Padding(
      padding: const EdgeInsets.all(AppSpacing.md),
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
              for (var i = 0; i < columns * 2; i++)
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

/// Brand chips over the salon's grid — "All" plus each live make with its
/// count; web's chips on `/avtosalonlar/{slug}[/{make}]`. Scrolls sideways
/// so a salon with many makes never wraps into a wall of chips.
class DealerMakeChips extends StatelessWidget {
  const DealerMakeChips({
    super.key,
    required this.makes,
    required this.selected,
    required this.onSelected,
  });

  final List<DealerMake> makes;
  final String? selected;
  final ValueChanged<String?> onSelected;

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      key: const Key('dealerMakeChips'),
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.md,
        AppSpacing.sm,
        AppSpacing.md,
        0,
      ),
      child: Row(
        children: [
          ChoiceChip(
            label: Text(context.l10n.dealerMakesAll),
            selected: selected == null,
            onSelected: (_) => onSelected(null),
          ),
          for (final make in makes) ...[
            const SizedBox(width: AppSpacing.xs),
            ChoiceChip(
              key: Key('dealerMakeChip-${make.make}'),
              label: Text('${make.make} ${make.count}'),
              selected: selected == make.make,
              onSelected: (_) => onSelected(make.make),
            ),
          ],
        ],
      ),
    );
  }
}
