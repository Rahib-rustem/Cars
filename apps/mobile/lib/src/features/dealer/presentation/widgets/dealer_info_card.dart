import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/media/app_network_image.dart';

/// Mirrors web's SalonInfoCard — logo, name, verified badge, address/city,
/// and a "Profilə bax" CTA, the whole card tappable through to the dealer's
/// own page. Deliberately compact (no description/hours/listing count —
/// those live on the dealer's own page, not crammed onto the listing).
class DealerInfoCard extends StatelessWidget {
  const DealerInfoCard({
    required this.companyName,
    required this.verified,
    this.logoUrl,
    this.address,
    this.city,
    this.onTap,
    super.key,
  });

  final String companyName;
  final bool verified;
  final String? logoUrl;
  final String? address;
  final String? city;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final location = [
      address,
      city,
    ].where((value) => value?.trim().isNotEmpty ?? false).join(', ');
    return Material(
      color: colors.surface,
      borderRadius: BorderRadius.circular(AppRadii.lg),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadii.lg),
        onTap: onTap,
        child: Container(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(AppRadii.lg),
            border: Border.all(
              color: colors.outlineVariant.withValues(alpha: 0.72),
            ),
          ),
          padding: const EdgeInsets.all(AppSpacing.sm),
          child: Row(
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(AppRadii.sm),
                child: SizedBox(
                  width: 48,
                  height: 48,
                  child: logoUrl == null
                      ? ColoredBox(
                          color: colors.surfaceContainerHighest,
                          child: Icon(
                            Icons.storefront_outlined,
                            color: colors.onSurfaceVariant,
                          ),
                        )
                      : AppNetworkImage(url: logoUrl, memoryWidth: 96),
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
                            companyName,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: Theme.of(context).textTheme.titleSmall
                                ?.copyWith(fontWeight: FontWeight.w700),
                          ),
                        ),
                        if (verified) ...[
                          const SizedBox(width: AppSpacing.xxs),
                          Tooltip(
                            message: context.l10n.detailVerifiedDealer,
                            child: Icon(
                              Icons.verified,
                              size: 16,
                              color: colors.primary,
                            ),
                          ),
                        ],
                      ],
                    ),
                    if (location.isNotEmpty) ...[
                      const SizedBox(height: 2),
                      Text(
                        location,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: colors.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              const SizedBox(width: AppSpacing.xs),
              Text(
                context.l10n.dealerCardCta,
                style: Theme.of(
                  context,
                ).textTheme.labelMedium?.copyWith(color: colors.primary),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
