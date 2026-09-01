import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/datetime/listing_posted_time.dart';
import 'package:avtoline_mobile/src/core/media/app_network_image.dart';
import 'package:avtoline_mobile/src/core/money/usd_azn.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_config.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_listing.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_providers.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/listing_card_badges.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/listing_spec_labels.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/widgets/favorite_button.dart';

/// Buyer listing card — layout mirrors web `CarCard.tsx` / `ListingCardFeatureIcons`.
class CatalogListingCard extends ConsumerWidget {
  const CatalogListingCard({required this.listing, this.onTap, super.key});

  final CatalogListing listing;
  final VoidCallback? onTap;

  static const _contentPadding = EdgeInsets.fromLTRB(10, 8, 10, 8);

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = Theme.of(context);
    final muted = theme.colorScheme.onSurfaceVariant;
    final config = ref.watch(catalogConfigProvider).value ?? const CatalogConfig.fallback();

    return Semantics(
      button: true,
      label: '${_titleLine(context)}, ${_priceSemantics(context, config)}',
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: theme.colorScheme.surface,
          borderRadius: BorderRadius.circular(AppRadii.sm),
          border: Border.all(color: AppColors.border),
          boxShadow: AppShadows.card,
        ),
        child: Material(
          color: Colors.transparent,
          borderRadius: BorderRadius.circular(AppRadii.sm),
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            onTap: onTap,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Stack(
                  children: [
                    AspectRatio(
                      aspectRatio: 4 / 3,
                      child: ColoredBox(
                        color: theme.colorScheme.surfaceContainerHighest,
                        child: AppNetworkImage(
                          url: listing.primaryImageUrl,
                          memoryWidth: 480,
                        ),
                      ),
                    ),
                    Positioned(
                      top: AppSpacing.xs,
                      right: AppSpacing.xs,
                      child: FavoriteButton(listingId: listing.id),
                    ),
                    Positioned(
                      top: AppSpacing.xs,
                      left: AppSpacing.xs,
                      child: ListingCardBadges(
                        listing: listing,
                        config: config,
                        display: ListingCardBadgeDisplay.icons,
                      ),
                    ),
                    Positioned(
                      right: AppSpacing.xs,
                      bottom: AppSpacing.xs,
                      child: ListingCardBadges(
                        listing: listing,
                        config: config,
                        display: ListingCardBadgeDisplay.text,
                      ),
                    ),
                  ],
                ),
                Expanded(
                  child: Padding(
                    padding: _contentPadding,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        _priceBlock(context, config),
                        const SizedBox(height: 2),
                        Text(
                          _titleLine(context),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: theme.textTheme.titleSmall?.copyWith(
                            fontWeight: FontWeight.w600,
                            height: 1.35,
                            color: AppColors.ink,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          _specLine(context),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: theme.textTheme.bodySmall?.copyWith(
                            height: 1.35,
                            color: AppColors.ink,
                          ),
                        ),
                        const Spacer(),
                        Text(
                          _footerLine(context, config),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: theme.textTheme.bodySmall?.copyWith(
                            height: 1.35,
                            color: muted,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _priceBlock(BuildContext context, CatalogConfig config) {
    final theme = Theme.of(context);
    final primaryStyle = theme.textTheme.titleMedium?.copyWith(
      fontWeight: FontWeight.w700,
      height: 1.25,
      color: AppColors.ink,
      fontSize: 16,
      fontFeatures: const [FontFeature.tabularFigures()],
    );
    final secondaryStyle = theme.textTheme.bodySmall?.copyWith(
      color: theme.colorScheme.onSurfaceVariant,
      fontWeight: FontWeight.w500,
      height: 1.25,
      fontSize: 12,
      fontFeatures: const [FontFeature.tabularFigures()],
    );

    final mainPrice = _mainPriceLabel(context, config);
    final originalPrice = _originalForeignPrice(context);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          mainPrice,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: primaryStyle,
        ),
        if (originalPrice != null) ...[
          const SizedBox(height: 2),
          Text(
            originalPrice,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: secondaryStyle,
          ),
        ],
      ],
    );
  }

  String _mainPriceLabel(BuildContext context, CatalogConfig config) {
    final l10n = context.l10n;
    if (listing.price == null) return l10n.catalogPriceOnRequest;

    final format = NumberFormat.decimalPattern(l10n.localeName);
    final foreign = isForeignCurrency(listing.currency);
    final approx = foreign || (config.effectiveOrderListingsEnabled && listing.availableByOrder);

    if (approx) {
      final azn = foreign
          ? (foreignToAzn(listing.price!, listing.currency) ?? listing.price!)
          : listing.price!;
      return l10n.catalogPriceApproxAzn('${format.format(azn)} ₼');
    }

    return '${format.format(listing.price)} ${listing.currency ?? ''}'.trim();
  }

  String? _originalForeignPrice(BuildContext context) {
    if (listing.price == null || !isForeignCurrency(listing.currency)) return null;
    final format = NumberFormat.decimalPattern(context.l10n.localeName);
    return '${format.format(listing.price)} ${listing.currency ?? ''}'.trim();
  }

  String _priceSemantics(BuildContext context, CatalogConfig config) {
    final original = _originalForeignPrice(context);
    final main = _mainPriceLabel(context, config);
    if (original == null) return main;
    return '$main $original';
  }

  String _titleLine(BuildContext context) {
    final l10n = context.l10n;
    final format = NumberFormat.decimalPattern(l10n.localeName);
    final parts = <String>[listing.title];
    if (listing.year != null) {
      parts.add('${listing.year} ${l10n.catalogYearSuffix}');
    }
    if (listing.mileage != null) {
      parts.add(l10n.catalogMileage(format.format(listing.mileage)));
    }
    return parts.join(', ');
  }

  String _specLine(BuildContext context) {
    final l10n = context.l10n;
    final format = NumberFormat.decimalPattern(l10n.localeName);
    return [
      if (listing.year != null) '${listing.year}',
      if (listing.mileage != null) l10n.catalogMileage(format.format(listing.mileage)),
      catalogFuelTypeLabel(l10n, listing.fuelType),
      catalogTransmissionLabel(l10n, listing.transmission),
    ].whereType<String>().join(', ');
  }

  String _place(BuildContext context, CatalogConfig config) {
    if (config.effectiveOrderListingsEnabled && listing.availableByOrder) {
      return context.l10n.catalogBadgeAvailableByOrder;
    }
    final location = listing.location?.trim();
    return location != null && location.isNotEmpty ? location : '';
  }

  String _footerLine(BuildContext context, CatalogConfig config) {
    final place = _place(context, config);
    final when = listing.createdAt == null
        ? null
        : formatListingPostedTime(context.l10n, listing.createdAt!);
    if (place.isNotEmpty && when != null) return '$place, $when';
    if (when != null) return when;
    if (place.isNotEmpty) return place;
    return '\u00a0';
  }
}
