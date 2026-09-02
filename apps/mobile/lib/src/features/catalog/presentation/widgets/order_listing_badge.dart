import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';

/// Shared “Sifarişlə” surfaces — mirrors web card / gallery badges.
enum OrderListingBadgeStyle {
  /// Violet text chip on listing cards (bottom-right of photo).
  card,
  /// Violet pill on the detail gallery overlay (same contrast as card).
  gallery,
}

class OrderListingBadge extends StatelessWidget {
  const OrderListingBadge({
    required this.style,
    super.key,
  });

  final OrderListingBadgeStyle style;

  static const _violet600 = Color(0xFF7C3AED);

  @override
  Widget build(BuildContext context) {
    final label = context.l10n.catalogBadgeAvailableByOrder;
    return switch (style) {
      OrderListingBadgeStyle.card => _VioletBadge(label: label, compact: true),
      OrderListingBadgeStyle.gallery => _VioletBadge(label: label, compact: false),
    };
  }
}

class _VioletBadge extends StatelessWidget {
  const _VioletBadge({
    required this.label,
    required this.compact,
  });

  final String label;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final padding = compact
        ? const EdgeInsets.symmetric(horizontal: 6)
        : const EdgeInsets.symmetric(horizontal: 10, vertical: 4);

    return DecoratedBox(
      decoration: BoxDecoration(
        color: OrderListingBadge._violet600,
        borderRadius: BorderRadius.circular(6),
        boxShadow: const [
          BoxShadow(
            color: Color(0x26000000),
            blurRadius: 4,
            offset: Offset(0, 1),
          ),
        ],
      ),
      child: compact
          ? SizedBox(
              height: 24,
              child: Padding(
                padding: padding,
                child: Center(child: _label(context)),
              ),
            )
          : Padding(
              padding: padding,
              child: _label(context),
            ),
    );
  }

  Widget _label(BuildContext context) => Text(
        label,
        style: Theme.of(context).textTheme.labelSmall?.copyWith(
              color: Colors.white,
              fontWeight: FontWeight.w600,
              fontSize: 12,
              height: 1.1,
              letterSpacing: compact ? 0.2 : 0,
            ),
      );
}
