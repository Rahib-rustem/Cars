import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/media/app_network_image.dart';
import 'package:avtoline_mobile/src/core/money/usd_azn.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_listing.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/widgets/favorite_button.dart';

class CatalogListingCard extends StatelessWidget {
  const CatalogListingCard({required this.listing, this.onTap, super.key});

  final CatalogListing listing;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) => Semantics(
    button: true,
    label: '${listing.title}, ${_price(context)}',
    child: DecoratedBox(
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.surface,
        borderRadius: BorderRadius.circular(AppRadii.md),
        border: Border.all(color: Theme.of(context).colorScheme.outlineVariant),
        boxShadow: AppShadows.card,
      ),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(AppRadii.md),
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
                      color: Theme.of(
                        context,
                      ).colorScheme.surfaceContainerHighest,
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
                  if (_badges(context).isNotEmpty)
                    Positioned(
                      top: AppSpacing.xs,
                      left: AppSpacing.xs,
                      child: Wrap(
                        spacing: AppSpacing.xxs,
                        children: _badges(context),
                      ),
                    ),
                ],
              ),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(
                    AppSpacing.sm,
                    AppSpacing.xs,
                    AppSpacing.sm,
                    AppSpacing.xs,
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        _price(context),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.titleMedium
                            ?.copyWith(
                              fontWeight: FontWeight.w800,
                              fontFeatures: const [
                                FontFeature.tabularFigures(),
                              ],
                            ),
                      ),
                      if (_originalUsdPrice(context) case final original?) ...[
                        Text(
                          original,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.bodySmall
                              ?.copyWith(
                                color: Theme.of(
                                  context,
                                ).colorScheme.onSurfaceVariant,
                                fontFeatures: const [
                                  FontFeature.tabularFigures(),
                                ],
                              ),
                        ),
                      ],
                      const SizedBox(height: AppSpacing.xxs),
                      Text(
                        listing.title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      const SizedBox(height: AppSpacing.xxs),
                      Text(
                        _metadata(context),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                      const Spacer(),
                      Text(
                        _place(context),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.labelSmall?.copyWith(
                          color: Theme.of(context).colorScheme.onSurfaceVariant,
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

  List<Widget> _badges(BuildContext context) => [
    if (listing.forParts)
      _CardBadge(
        label: context.l10n.catalogBadgeAccidentDamaged,
        color: Theme.of(context).colorScheme.error,
      ),
    if (listing.showOfficialBadge)
      _CardBadge(
        label: context.l10n.catalogBadgeOfficial,
        color: const Color(0xFF047857),
      ),
    if (listing.showSalonBadge)
      _CardBadge(
        label: context.l10n.catalogBadgeSalon,
        color: const Color(0xFF059669),
      ),
    if (listing.showOrderBadge)
      _CardBadge(
        label: context.l10n.catalogBadgeAvailableByOrder,
        color: const Color(0xFF7C3AED),
      ),
  ].take(2).toList();

  String _price(BuildContext context) {
    if (listing.price == null) return context.l10n.catalogPriceOnRequest;
    final format = NumberFormat.decimalPattern(context.l10n.localeName);
    final isApprox = isForeignCurrency(listing.currency) || listing.availableByOrder;
    if (isApprox) {
      final azn = foreignToAzn(listing.price!, listing.currency) ?? listing.price!;
      return '≈ ${format.format(azn)} ₼';
    }
    return '${format.format(listing.price)} ${listing.currency ?? ''}'.trim();
  }

  String? _originalUsdPrice(BuildContext context) {
    if (listing.price == null || !isForeignCurrency(listing.currency)) return null;
    final format = NumberFormat.decimalPattern(context.l10n.localeName);
    return '${format.format(listing.price)} ${listing.currency ?? ''}'.trim();
  }

  String _metadata(BuildContext context) => [
    if (listing.year != null) '${listing.year}',
    if (listing.mileage != null)
      context.l10n.catalogMileage(
        NumberFormat.decimalPattern(
          context.l10n.localeName,
        ).format(listing.mileage),
      ),
  ].join(', ');

  /// Mirrors web CarCard: by-order listings replace the city with Sifarişlə.
  String _place(BuildContext context) {
    if (listing.availableByOrder) {
      return context.l10n.catalogBadgeAvailableByOrder;
    }
    final location = listing.location?.trim();
    return location != null && location.isNotEmpty ? location : '\u00a0';
  }
}

/// Small colored text pill overlaid on a card's photo — mirrors web's
/// CARD_TEXT_KEYS badges (forParts/availableByOrder).
class _CardBadge extends StatelessWidget {
  const _CardBadge({required this.label, required this.color});

  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: BoxDecoration(
      color: color,
      borderRadius: BorderRadius.circular(4),
    ),
    child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: 3, vertical: 0.5),
      child: Text(
        label,
        style: const TextStyle(
          color: Colors.white,
          fontWeight: FontWeight.w700,
          fontSize: 10,
          height: 1.2,
        ),
      ),
    ),
  );
}
