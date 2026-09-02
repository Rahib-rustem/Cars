import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_config.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_listing.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/order_listing_badge.dart';

/// Web `ListingCardFeatureIcons` parity — icon chips top-left, text chips bottom-right.
class ListingCardBadges extends StatelessWidget {
  const ListingCardBadges({
    required this.listing,
    this.config = const CatalogConfig.fallback(),
    this.display = ListingCardBadgeDisplay.all,
    super.key,
  });

  final CatalogListing listing;
  final CatalogConfig config;
  final ListingCardBadgeDisplay display;

  @override
  Widget build(BuildContext context) {
    final textBadges = display == ListingCardBadgeDisplay.icons
        ? const <Widget>[]
        : _textBadges(context);
    final iconBadges = display == ListingCardBadgeDisplay.text
        ? const <Widget>[]
        : _iconBadges(context);

    if (textBadges.isEmpty && iconBadges.isEmpty) {
      return const SizedBox.shrink();
    }

    return Column(
      crossAxisAlignment: display == ListingCardBadgeDisplay.text
          ? CrossAxisAlignment.end
          : CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        if (iconBadges.isNotEmpty)
          Wrap(spacing: 4, runSpacing: 4, children: iconBadges),
        if (textBadges.isNotEmpty)
          Wrap(
            spacing: 4,
            runSpacing: 4,
            alignment: display == ListingCardBadgeDisplay.text
                ? WrapAlignment.end
                : WrapAlignment.start,
            children: textBadges,
          ),
      ],
    );
  }

  List<Widget> _textBadges(BuildContext context) {
    final l10n = context.l10n;
    final chips = <Widget>[];

    void add(String label, Color color) {
      chips.add(_ListingCardTextBadge(label: label, color: color));
    }

    if (listing.forParts) {
      add(l10n.catalogBadgeAccidentDamaged, const Color(0xFFDC2626));
    }
    if (listing.showOfficialBadgeFor(config)) {
      add(l10n.catalogBadgeOfficial, const Color(0xFF047857));
    }
    if (listing.showSalonBadgeFor(config)) {
      add(l10n.catalogBadgeSalon, const Color(0xFF0F766E));
    }
    if (listing.showOrderBadgeFor(config)) {
      chips.add(const OrderListingBadge(style: OrderListingBadgeStyle.card));
    }

    return chips.take(2).toList();
  }

  List<Widget> _iconBadges(BuildContext context) {
    final l10n = context.l10n;
    final chips = <Widget>[];

    if (listing.barterPossible) {
      chips.add(
        _ListingCardIconBadge(
          label: l10n.catalogBadgeBarter,
          color: const Color(0xFF10B981),
          child: const Icon(Icons.swap_horiz, size: 10, color: Colors.white),
        ),
      );
    }
    if (listing.creditAvailable) {
      chips.add(
        _ListingCardIconBadge(
          label: l10n.catalogBadgeCredit,
          color: const Color(0xFFF59E0B),
          child: const Text(
            '%',
            style: TextStyle(
              color: Colors.white,
              fontSize: 9,
              fontWeight: FontWeight.w700,
              height: 1,
            ),
          ),
        ),
      );
    }
    if (listing.vinVerified) {
      chips.add(
        _ListingCardIconBadge(
          label: l10n.catalogBadgeVin,
          color: const Color(0xFF334155),
          child: const Text(
            'VIN',
            style: TextStyle(
              color: Colors.white,
              fontSize: 7,
              fontWeight: FontWeight.w700,
              height: 1,
              letterSpacing: -0.2,
            ),
          ),
        ),
      );
    }

    return chips;
  }
}

enum ListingCardBadgeDisplay { all, icons, text }

class _ListingCardTextBadge extends StatelessWidget {
  const _ListingCardTextBadge({required this.label, required this.color});

  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: BoxDecoration(
      color: color,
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

class _ListingCardIconBadge extends StatelessWidget {
  const _ListingCardIconBadge({
    required this.label,
    required this.color,
    required this.child,
  });

  final String label;
  final Color color;
  final Widget child;

  @override
  Widget build(BuildContext context) => Semantics(
    label: label,
    child: Tooltip(
      message: label,
      child: DecoratedBox(
        decoration: BoxDecoration(color: color, shape: BoxShape.circle),
        child: SizedBox(width: 20, height: 20, child: Center(child: child)),
      ),
    ),
  );
}
