import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/media/app_network_image.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/widgets/dealer_logo.dart';

/// Directory grid tile — mirrors web's `DealerCard.tsx` shape (cover photo,
/// logo overlapping its bottom edge, name + badge, tagline, description,
/// location, footer bar with the active-listing count) rather than
/// [DealerInfoCard]'s single-dealer row, which stays as-is for the listing
/// detail page it was built for (§7 — 2 sütun mobil grid).
///
/// Not a literal copy of any reference design — own color/spacing choices,
/// tuned down from an earlier pass that used a saturated, name-hashed color
/// across the whole header band (2026-09-05, istifadəçi: "gözü qamaşdırır,
/// kart formasında görmək olmur") — the cover area is now a real photo when
/// one exists, or a quiet neutral fallback when it doesn't; the hashed tone
/// is reserved for the small logo chip only, same as web. A second pass
/// (same day, istifadəçi: "ad tam görünmür, ünvan tam görünmür, kartda çox
/// boş yer var") let the name/address wrap to 2 lines and pins the footer to
/// the card's bottom edge with a `Spacer` — mirrors web's `mt-auto` — so a
/// dealer missing a tagline/description doesn't just trail off into blank
/// space below the footer.
class DealerGridCard extends StatelessWidget {
  const DealerGridCard({
    required this.companyName,
    this.tagline,
    this.description,
    this.official = false,
    this.logoUrl,
    this.coverPhotoUrl,
    this.address,
    this.city,
    this.activeListingCount = 0,
    this.onTap,
    super.key,
  });

  final String companyName;
  final String? tagline;
  final String? description;
  final bool official;
  final String? logoUrl;
  final String? coverPhotoUrl;
  final String? address;
  final String? city;
  final int activeListingCount;
  final VoidCallback? onTap;

  static const _headerHeight = 108.0;
  static const _logoSize = 52.0;
  static const _logoOverlap = _logoSize / 2;
  static const _headerRadius = Radius.circular(AppRadii.lg);

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final location = [
      address,
      city,
    ].where((value) => value?.trim().isNotEmpty ?? false).join(', ');
    final hasCover = coverPhotoUrl?.trim().isNotEmpty ?? false;

    return Material(
      // A hair off pure white — indistinguishable from the page background
      // otherwise, leaving only the shadow to separate the two (2026-09-05,
      // istifadəçi: "kartın aşağı hissəsinin bg rəngini azca ağdan
      // fərqləndirək").
      color: colors.surfaceContainerLow,
      borderRadius: BorderRadius.circular(AppRadii.lg),
      // A visible shadow (not just a hairline border) is what actually
      // reads as "a card" against the page background, at this small size.
      elevation: 0,
      shadowColor: Colors.transparent,
      child: Container(
        decoration: BoxDecoration(
          color: colors.surfaceContainerLow,
          borderRadius: BorderRadius.circular(AppRadii.lg),
          border: Border.all(
            color: colors.outlineVariant.withValues(alpha: 0.4),
          ),
          boxShadow: isDark ? null : AppShadows.card,
        ),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              SizedBox(
                height: _headerHeight,
                child: Stack(
                  // The Stack itself must stay unclipped for the logo to
                  // overlap past the header's bottom edge — the cover
                  // photo/fallback gets its own explicit ClipRRect instead,
                  // rounded on the top corners only, so it can never paint
                  // past the card's edge regardless (2026-09-05,
                  // istifadəçi: "cover şəkillər bir az kənara çıxır").
                  clipBehavior: Clip.none,
                  children: [
                    Positioned.fill(
                      child: ClipRRect(
                        borderRadius: const BorderRadius.only(
                          topLeft: _headerRadius,
                          topRight: _headerRadius,
                        ),
                        child: hasCover
                            ? AppNetworkImage(
                                url: coverPhotoUrl,
                                memoryWidth: 360,
                              )
                            : _CoverFallback(name: companyName),
                      ),
                    ),
                    Positioned(
                      left: AppSpacing.sm,
                      bottom: -_logoOverlap,
                      child: DealerLogo(
                        name: companyName,
                        url: logoUrl,
                        size: _logoSize,
                        borderRadius: AppRadii.md,
                        badge: true,
                      ),
                    ),
                  ],
                ),
              ),
              // Expanded (not a plain Padding) so the Column below gets a
              // tight height to work with — the `Spacer()` further down
              // needs a bounded main axis to push the footer to the
              // bottom, the same effect as web's `mt-auto`.
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(
                    AppSpacing.sm,
                    _logoOverlap + AppSpacing.xs,
                    AppSpacing.sm,
                    AppSpacing.sm,
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Expanded(
                            child: Text(
                              companyName,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: Theme.of(context).textTheme.titleSmall
                                  ?.copyWith(fontWeight: FontWeight.w700),
                            ),
                          ),
                          if (official) ...[
                            const SizedBox(width: AppSpacing.xxs),
                            Padding(
                              padding: const EdgeInsets.only(top: 1),
                              child: Tooltip(
                                message: context.l10n.detailOfficialDistributor,
                                child: Icon(
                                  Icons.verified,
                                  size: 15,
                                  color: colors.primary,
                                ),
                              ),
                            ),
                          ],
                        ],
                      ),
                      if (official) ...[
                        const SizedBox(height: 2),
                        Text(
                          context.l10n.detailOfficialDistributor,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.bodySmall
                              ?.copyWith(
                                color: colors.primary,
                                fontWeight: FontWeight.w600,
                                fontSize: 11,
                              ),
                        ),
                      ] else if (tagline?.trim().isNotEmpty ?? false) ...[
                        const SizedBox(height: 2),
                        Text(
                          tagline!.trim(),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.bodySmall
                              ?.copyWith(
                                color: colors.onSurface,
                                fontWeight: FontWeight.w600,
                                fontSize: 11,
                              ),
                        ),
                      ],
                      if (description?.trim().isNotEmpty ?? false) ...[
                        const SizedBox(height: 5),
                        // Italic, no icon — reads as the salon's own words,
                        // clearly distinct from the location line right
                        // below it (2026-09-05, istifadəçi: "təsvir ilə
                        // ünvan bir-birindən seçilmir").
                        Text(
                          description!.trim(),
                          maxLines: 3,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.bodySmall
                              ?.copyWith(
                                color: colors.onSurfaceVariant,
                                fontSize: 10.5,
                                height: 1.3,
                                fontStyle: FontStyle.italic,
                              ),
                        ),
                      ],
                      if (location.isNotEmpty) ...[
                        const SizedBox(height: 6),
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Padding(
                              padding: const EdgeInsets.only(top: 1.5),
                              child: Icon(
                                Icons.location_on_outlined,
                                size: 12,
                                color: colors.onSurface.withValues(alpha: 0.7),
                              ),
                            ),
                            const SizedBox(width: 3),
                            Expanded(
                              child: Text(
                                location,
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: Theme.of(context).textTheme.bodySmall
                                    ?.copyWith(
                                      color: colors.onSurface.withValues(
                                        alpha: 0.85,
                                      ),
                                      fontSize: 10.5,
                                      fontWeight: FontWeight.w500,
                                      height: 1.2,
                                    ),
                              ),
                            ),
                          ],
                        ),
                      ],
                      const SizedBox(height: AppSpacing.xs),
                      // Pushes the footer to the card's bottom edge no
                      // matter how little of the optional content above is
                      // present — a dealer with just a name and an address
                      // reads as a deliberately spare card, not an
                      // unfinished one trailing off into blank space.
                      const Spacer(),
                      // TODO: reytinq (ulduzlar) burada, elan sayının
                      // yanında — hələ backend-də yoxdur (gələcək iş).
                      Container(
                        padding: const EdgeInsets.only(top: AppSpacing.xs),
                        decoration: BoxDecoration(
                          border: Border(
                            top: BorderSide(
                              color: colors.outlineVariant.withValues(
                                alpha: 0.35,
                              ),
                            ),
                          ),
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            // Icon + bare number, not a full phrase — frees
                            // up room for the CTA on the right, which is
                            // the part that actually needed to be legible
                            // (2026-09-05, istifadəçi: "sağa ox işarəsinin
                            // nə olduğunu anlamır" — a bare chevron read as
                            // decoration, not a "tap here" affordance).
                            //
                            // Both halves are Flexible — at this card's
                            // width, "N" plus "Daha ətraflı ›" is a tight
                            // fit even in Azerbaijani, and EN/RU run longer
                            // still; wrapping instead of a bare Row on
                            // either side is what keeps a locale change
                            // from silently overflowing (caught by
                            // dealer_grid_card_test.dart's own layout, not
                            // by eye — this shipped without ever being run
                            // against a live layout check).
                            Flexible(
                              child: Semantics(
                                container: true,
                                label: context.l10n.dealerActiveListingsCount(
                                  activeListingCount,
                                ),
                                child: ExcludeSemantics(
                                  child: Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Icon(
                                        Icons.directions_car_outlined,
                                        size: 13,
                                        color: colors.onSurfaceVariant,
                                      ),
                                      const SizedBox(width: 3),
                                      Text(
                                        '$activeListingCount',
                                        overflow: TextOverflow.ellipsis,
                                        style: Theme.of(context)
                                            .textTheme
                                            .labelSmall
                                            ?.copyWith(
                                              color: colors.onSurfaceVariant,
                                              fontWeight: FontWeight.w700,
                                              fontSize: 11,
                                            ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(width: AppSpacing.xs),
                            Flexible(
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Flexible(
                                    child: Text(
                                      context.l10n.dealerCardCta,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: Theme.of(context)
                                          .textTheme
                                          .labelSmall
                                          ?.copyWith(
                                            color: colors.primary,
                                            fontWeight: FontWeight.w700,
                                            fontSize: 10.5,
                                          ),
                                    ),
                                  ),
                                  const SizedBox(width: 1),
                                  Icon(
                                    Icons.chevron_right_rounded,
                                    size: 15,
                                    color: colors.primary,
                                  ),
                                ],
                              ),
                            ),
                          ],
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
    );
  }
}

/// Soft neutral cover fallback — mirrors web's `DealerCoverFallback` (a
/// quiet slate gradient with the name as text), deliberately NOT tinted per
/// dealer the way the logo chip is: a full-width saturated band was what
/// made the first pass of this card hard to look at.
class _CoverFallback extends StatelessWidget {
  const _CoverFallback({required this.name});

  final String name;

  @override
  Widget build(BuildContext context) => Container(
    alignment: Alignment.center,
    padding: const EdgeInsets.symmetric(horizontal: AppSpacing.lg),
    decoration: const BoxDecoration(
      gradient: LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [Color(0xFFF1F5F9), Color(0xFFE2E8F0)],
      ),
    ),
    child: Text(
      name,
      textAlign: TextAlign.center,
      maxLines: 2,
      overflow: TextOverflow.ellipsis,
      style: Theme.of(context).textTheme.bodySmall?.copyWith(
        color: const Color(0xFF64748B),
        fontWeight: FontWeight.w600,
      ),
    ),
  );
}
