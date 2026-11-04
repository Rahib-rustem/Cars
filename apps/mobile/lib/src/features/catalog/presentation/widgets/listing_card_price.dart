import 'package:avtoline_mobile/src/core/money/usd_azn.dart';

/// Dot-grouped digits — matches `@cars/shared` `formatListingCardDigits`.
String formatListingCardDigits(num value) {
  final digits = value.round().toString().replaceAll(RegExp(r'\D'), '');
  if (digits.isEmpty) return '0';
  return digits.replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => '.');
}

String formatListingCardAzn(num value) => '${formatListingCardDigits(value)} ₼';

/// Compact glyph for listing card/detail prices — full code goes in tooltip/semantics.
String listingCardCurrencySymbol(String? currency) =>
    switch (currency?.toUpperCase()) {
      'USD' => r'$',
      'EUR' => '€',
      'AZN' => '₼',
      final code => code ?? '',
    };

class ListingCardPriceRowData {
  const ListingCardPriceRowData({
    required this.primaryLabel,
    this.foreignAmount,
    this.foreignCurrency,
    this.isApprox = false,
    this.foreignIsApprox = false,
  });

  final String? foreignAmount;
  final String? foreignCurrency;
  final String primaryLabel;
  final bool isApprox;
  final bool foreignIsApprox;
}

/// Card/detail price — AZN large on top, foreign small below; ≈ only for Sifarişlə.
ListingCardPriceRowData? buildListingCardPriceRow({
  required num? price,
  required String? currency,
  required bool availableByOrder,
  required bool orderListingsEnabled,
  required String Function(String aznWithSymbol) approxAzn,
  String? onRequestLabel,
  /// Sifarişlə, customs NOT in the price: ≈ price + customs estimate in AZN.
  /// As on the source (and web), the headline is the biggest figure — the total.
  num? orderTotalAzn,
}) {
  if (price == null) {
    return onRequestLabel == null
        ? null
        : ListingCardPriceRowData(primaryLabel: onRequestLabel);
  }

  final foreign = isForeignCurrency(currency);
  final isByOrderApprox = orderListingsEnabled && availableByOrder;

  if (isByOrderApprox && orderTotalAzn != null && orderTotalAzn > 0) {
    return ListingCardPriceRowData(
      primaryLabel: approxAzn(formatListingCardAzn(orderTotalAzn)),
      isApprox: true,
    );
  }

  if (foreign) {
    final azn = foreignToAzn(price, currency) ?? price;
    final aznLabel = isByOrderApprox
        ? approxAzn(formatListingCardAzn(azn))
        : formatListingCardAzn(azn);
    return ListingCardPriceRowData(
      foreignAmount: formatListingCardDigits(price),
      foreignCurrency: currency?.toUpperCase(),
      primaryLabel: aznLabel,
      isApprox: isByOrderApprox,
      foreignIsApprox: isByOrderApprox,
    );
  }

  if (isByOrderApprox) {
    return ListingCardPriceRowData(
      primaryLabel: approxAzn(formatListingCardAzn(price)),
      isApprox: true,
    );
  }

  final suffix = _currencySuffix(currency);
  return ListingCardPriceRowData(
    primaryLabel: '${formatListingCardDigits(price)} $suffix'.trim(),
  );
}

String _currencySuffix(String? currency) => switch (currency?.toUpperCase()) {
  null || 'AZN' => '₼',
  final code => code,
};
