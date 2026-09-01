import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/listing_card_price.dart';

/// Foreign currency left, AZN (or single price) right — matches web mobile cards.
class ListingCardPriceRowView extends StatelessWidget {
  const ListingCardPriceRowView({
    required this.row,
    this.primaryStyle,
    this.foreignStyle,
    this.compact = false,
    super.key,
  });

  final ListingCardPriceRowData row;
  final TextStyle? primaryStyle;
  final TextStyle? foreignStyle;
  /// Grid cards — scale the whole row down to avoid overflow in narrow cells.
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final foreign = foreignStyle ??
        theme.textTheme.bodySmall?.copyWith(
          color: theme.colorScheme.onSurfaceVariant,
          fontWeight: FontWeight.w500,
          height: 1.25,
          fontSize: 12,
          fontFeatures: const [FontFeature.tabularFigures()],
        );
    final primary = primaryStyle ??
        theme.textTheme.titleMedium?.copyWith(
          fontWeight: FontWeight.w700,
          height: 1.25,
          fontSize: 16,
          fontFeatures: const [FontFeature.tabularFigures()],
        );

    if (compact) {
      return Row(
        crossAxisAlignment: CrossAxisAlignment.baseline,
        textBaseline: TextBaseline.alphabetic,
        children: [
          if (row.foreignLabel != null)
            Expanded(
              child: Text(
                row.foreignLabel!,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: foreign,
              ),
            )
          else
            const Spacer(),
          const SizedBox(width: 8),
          Flexible(
            flex: 0,
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 106),
              child: Text(
                row.primaryLabel,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                textAlign: TextAlign.right,
                style: primary,
              ),
            ),
          ),
        ],
      );
    }

    return Row(
      crossAxisAlignment: CrossAxisAlignment.baseline,
      textBaseline: TextBaseline.alphabetic,
      children: [
        Expanded(
          child: row.foreignLabel == null
              ? const SizedBox.shrink()
              : Text(
                  row.foreignLabel!,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: foreign,
                ),
        ),
        const SizedBox(width: 8),
        Flexible(
          child: Text(
            row.primaryLabel,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            textAlign: TextAlign.right,
            style: primary,
          ),
        ),
      ],
    );
  }
}
