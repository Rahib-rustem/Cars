import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/listing_card_price.dart';

class _ForeignCurrencyGlyph extends StatelessWidget {
  const _ForeignCurrencyGlyph({
    required this.currency,
    required this.style,
  });

  final String currency;
  final TextStyle? style;

  @override
  Widget build(BuildContext context) {
    final code = currency.toUpperCase();
    final symbol = listingCardCurrencySymbol(code);
    return Tooltip(
      message: code,
      child: Semantics(
        label: code,
        excludeSemantics: true,
        child: Text(
          symbol,
          maxLines: 1,
          softWrap: false,
          style: style?.copyWith(fontWeight: FontWeight.w600),
        ),
      ),
    );
  }
}

/// AZN large on top; foreign small below — grouped left; never ellipsis, scale down if tight.
class ListingCardPriceRowView extends StatelessWidget {
  const ListingCardPriceRowView({
    required this.row,
    this.primaryStyle,
    this.foreignStyle,
    super.key,
  });

  final ListingCardPriceRowData row;
  final TextStyle? primaryStyle;
  final TextStyle? foreignStyle;

  Text _priceText(String value, TextStyle? style) {
    return Text(
      value,
      maxLines: 1,
      softWrap: false,
      style: style,
    );
  }

  Widget _scaleToFit(Widget child) {
    return Align(
      alignment: Alignment.centerLeft,
      child: FittedBox(
        fit: BoxFit.scaleDown,
        alignment: Alignment.centerLeft,
        child: child,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final showForeign =
        row.foreignAmount != null && row.foreignCurrency != null;

    final foreign = foreignStyle ??
        theme.textTheme.bodySmall?.copyWith(
          color: theme.colorScheme.onSurfaceVariant,
          fontWeight: FontWeight.w500,
          height: 1.2,
          fontSize: 11,
          fontFeatures: const [FontFeature.tabularFigures()],
        );
    final primary = primaryStyle ??
        theme.textTheme.titleMedium?.copyWith(
          fontWeight: FontWeight.w700,
          height: 1.25,
          fontSize: showForeign ? 16 : 16,
          fontFeatures: const [FontFeature.tabularFigures()],
        );

    if (!showForeign) {
      return _scaleToFit(_priceText(row.primaryLabel, primary));
    }

    final foreignLine = row.foreignIsApprox
        ? '≈ ${row.foreignAmount}'
        : row.foreignAmount!;

    return _scaleToFit(
      Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _priceText(row.primaryLabel, primary),
          Row(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.baseline,
            textBaseline: TextBaseline.alphabetic,
            children: [
              _priceText(foreignLine, foreign),
              const SizedBox(width: 2),
              _ForeignCurrencyGlyph(
                currency: row.foreignCurrency!,
                style: foreign,
              ),
            ],
          ),
        ],
      ),
    );
  }
}
