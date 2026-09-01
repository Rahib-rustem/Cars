import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';

/// Shared “Sifarişlə” surfaces — mirrors web card / gallery / detail price chip.
enum OrderListingBadgeStyle {
  /// Violet text chip on listing cards (bottom-right of photo).
  card,
  /// Dark purple pill on the detail gallery overlay.
  gallery,
  /// Indigo chip above price on detail — clock + label + info affordance.
  priceChip,
}

class OrderListingBadge extends StatelessWidget {
  const OrderListingBadge({
    required this.style,
    this.infoTooltip,
    super.key,
  });

  final OrderListingBadgeStyle style;
  final String? infoTooltip;

  static const _violet600 = Color(0xFF7C3AED);
  static const _purple950 = Color(0xFF3B0764);
  static const _purple400 = Color(0xFFC084FC);
  static const _indigo50 = Color(0xFFEEF2FF);
  static const _indigo200 = Color(0xFFC7D2FE);
  static const _indigo600 = Color(0xFF4F46E5);
  static const _indigo900 = Color(0xFF312E81);

  @override
  Widget build(BuildContext context) {
    final label = context.l10n.catalogBadgeAvailableByOrder;
    return switch (style) {
      OrderListingBadgeStyle.card => _CardBadge(label: label),
      OrderListingBadgeStyle.gallery => _GalleryBadge(label: label),
      OrderListingBadgeStyle.priceChip => _PriceChipBadge(
          label: label,
          infoTooltip: infoTooltip,
        ),
    };
  }
}

class _CardBadge extends StatelessWidget {
  const _CardBadge({required this.label});

  final String label;

  @override
  Widget build(BuildContext context) => DecoratedBox(
        decoration: BoxDecoration(
          color: OrderListingBadge._violet600,
          borderRadius: BorderRadius.circular(6),
        ),
        child: SizedBox(
          height: 24,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 6),
            child: Center(
              child: Text(
                label,
                style: Theme.of(context).textTheme.labelSmall?.copyWith(
                      color: Colors.white,
                      fontWeight: FontWeight.w600,
                      fontSize: 12,
                      height: 1,
                      letterSpacing: 0.2,
                    ),
              ),
            ),
          ),
        ),
      );
}

class _GalleryBadge extends StatelessWidget {
  const _GalleryBadge({required this.label});

  final String label;

  @override
  Widget build(BuildContext context) => DecoratedBox(
        decoration: BoxDecoration(
          color: OrderListingBadge._purple950.withValues(alpha: 0.85),
          borderRadius: BorderRadius.circular(6),
          border: Border.all(
            color: OrderListingBadge._purple400.withValues(alpha: 0.3),
          ),
          boxShadow: const [
            BoxShadow(
              color: Color(0x1A000000),
              blurRadius: 4,
              offset: Offset(0, 1),
            ),
          ],
        ),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
          child: Text(
            label,
            style: Theme.of(context).textTheme.labelSmall?.copyWith(
                  color: Colors.white,
                  fontWeight: FontWeight.w700,
                  fontSize: 12,
                  height: 1.2,
                ),
          ),
        ),
      );
}

class _PriceChipBadge extends StatelessWidget {
  const _PriceChipBadge({
    required this.label,
    this.infoTooltip,
  });

  final String label;
  final String? infoTooltip;

  @override
  Widget build(BuildContext context) {
    final info = infoTooltip?.trim();
    return DecoratedBox(
      decoration: BoxDecoration(
        color: OrderListingBadge._indigo50.withValues(alpha: 0.8),
        borderRadius: BorderRadius.circular(6),
        border: Border.all(
          color: OrderListingBadge._indigo200.withValues(alpha: 0.8),
        ),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 2),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(
              Icons.access_time_rounded,
              size: 13,
              color: OrderListingBadge._indigo600,
            ),
            const SizedBox(width: 6),
            Text(
              label,
              style: Theme.of(context).textTheme.labelSmall?.copyWith(
                    fontWeight: FontWeight.w600,
                    fontSize: 11,
                    height: 1.2,
                    color: OrderListingBadge._indigo900,
                  ),
            ),
            if (info != null && info.isNotEmpty) ...[
              const SizedBox(width: 4),
              Tooltip(
                message: info,
                triggerMode: TooltipTriggerMode.tap,
                child: Icon(
                  Icons.info_outline_rounded,
                  size: 14,
                  color: OrderListingBadge._indigo600.withValues(alpha: 0.85),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
