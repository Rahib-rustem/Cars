import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/datetime/listing_posted_time.dart';
import 'package:avtoline_mobile/src/core/media/app_network_image.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_config.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_listing.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_providers.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/listing_card_badges.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/listing_card_price.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/listing_card_price_row_view.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/listing_spec_labels.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/widgets/favorite_button.dart';

/// Grid cell height for a [cellWidth]-wide card: the 4:3 photo plus the
/// worst-case text below it (2-line foreign-currency price + title + spec
/// + footer). Every grid this card sits in used to pass one fixed
/// `mainAxisExtent` constant regardless of actual cell width — but the
/// photo grows with cell width (`AspectRatio` 4/3) while the text below it
/// does not, so wider cells (bigger phones, or 3-4 column tablets) left
/// less room for the same three lines and overflowed at the bottom
/// (reported 2026-09-05 on both the home catalog grid and a dealer's own
/// listings grid). `122` is the measured fixed content height (padding +
/// 2-line price row + title + spec + footer) plus a small safety margin.
double catalogListingCardHeight(double cellWidth) => cellWidth * 3 / 4 + 122;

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
    final config =
        ref.watch(catalogConfigProvider).value ??
        const CatalogConfig.fallback();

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
                  child: Stack(
                    children: [
                      Padding(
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
                      // Below the photo, in the card's own white content area — not
                      // overlaid on the image — matching web's CarCard.tsx. Box is
                      // 26px around a 14px icon (6px hug each side); offsetting by
                      // contentPadding minus that hug (10-6, 8-6) lands the icon
                      // itself flush with the price row's own left/top edge, same
                      // as the web version's right-2/top-1.5 math.
                      Positioned(
                        top: 2,
                        right: 4,
                        child: FavoriteButton(listingId: listing.id),
                      ),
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

  Widget _priceBlock(BuildContext context, CatalogConfig config) {
    final l10n = context.l10n;
    final row = buildListingCardPriceRow(
      price: listing.price,
      currency: listing.currency,
      availableByOrder: listing.availableByOrder,
      orderListingsEnabled: config.effectiveOrderListingsEnabled,
      approxAzn: l10n.catalogPriceApproxAzn,
      onRequestLabel: l10n.catalogPriceOnRequest,
      orderTotalAzn: listing.orderTotalAzn,
    );
    if (row == null) {
      return Text(
        l10n.catalogPriceOnRequest,
        maxLines: 1,
        softWrap: false,
        style: Theme.of(context).textTheme.titleMedium?.copyWith(
          fontWeight: FontWeight.w700,
          fontSize: 16,
        ),
      );
    }
    return ListingCardPriceRowView(row: row);
  }

  String _priceSemantics(BuildContext context, CatalogConfig config) {
    final row = buildListingCardPriceRow(
      price: listing.price,
      currency: listing.currency,
      availableByOrder: listing.availableByOrder,
      orderListingsEnabled: config.effectiveOrderListingsEnabled,
      approxAzn: context.l10n.catalogPriceApproxAzn,
      orderTotalAzn: listing.orderTotalAzn,
    );
    if (row == null) return context.l10n.catalogPriceOnRequest;
    if (row.foreignAmount == null || row.foreignCurrency == null) {
      return row.primaryLabel;
    }
    return '${row.primaryLabel} ${row.foreignAmount} ${row.foreignCurrency}';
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
      if (listing.mileage != null)
        l10n.catalogMileage(format.format(listing.mileage)),
      catalogFuelTypeLabel(l10n, listing.fuelType),
      catalogTransmissionLabel(l10n, listing.transmission),
    ].whereType<String>().join(', ');
  }

  String _place(BuildContext context, CatalogConfig config) {
    // By-order cars are not in a city yet — "Sifarişlə, bugün 21:31", as the
    // source and web write it (2026-11-03; it used to be left empty here).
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
