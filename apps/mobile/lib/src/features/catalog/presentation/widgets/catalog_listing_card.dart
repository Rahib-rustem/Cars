import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/media/app_network_image.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_listing.dart';

class CatalogListingCard extends StatelessWidget {
  const CatalogListingCard({required this.listing, this.onTap, super.key});

  final CatalogListing listing;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final price = listing.price == null
        ? context.l10n.catalogPriceOnRequest
        : '${NumberFormat.decimalPattern(context.l10n.localeName).format(listing.price)} ${listing.currency ?? ''}'
              .trim();
    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Row(
          children: [
            SizedBox(
              width: 136,
              height: double.infinity,
              child: AppNetworkImage(
                url: listing.primaryImageUrl,
                memoryWidth: 360,
              ),
            ),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.all(AppSpacing.md),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      listing.title,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    const SizedBox(height: AppSpacing.xs),
                    Text(
                      price,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.titleSmall?.copyWith(
                        color: Theme.of(context).colorScheme.primary,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const Spacer(),
                    Text(
                      _metadata(context),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  String _metadata(BuildContext context) => [
    if (listing.year != null) '${listing.year}',
    if (listing.mileage != null)
      context.l10n.catalogMileage(
        NumberFormat.decimalPattern(
          context.l10n.localeName,
        ).format(listing.mileage),
      ),
  ].join(' · ');
}
