import 'package:avtoline_mobile/src/core/money/usd_azn.dart';

/// Dot-grouped digits — matches `@cars/shared` `formatListingCardDigits`.
String formatListingCardDigits(num value) {
  final digits = value.round().toString().replaceAll(RegExp(r'\D'), '');
  if (digits.isEmpty) return '0';
  return digits.replaceAllMapped(
    RegExp(r'\B(?=(\d{3})+(?!\d))'),
    (_) => '.',
  );
}

String formatListingCardAzn(num value) => '${formatListingCardDigits(value)} ₼';

/// Compact glyph for listing card/detail prices — full code goes in tooltip/semantics.
String listingCardCurrencySymbol(String? currency) => switch (currency?.toUpperCase()) {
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
  });

  final String? foreignAmount;
  final String? foreignCurrency;
  final String primaryLabel;
  final bool isApprox;
}

/// Card/detail price row — foreign + glyph, then AZN on **one line**, grouped left.
ListingCardPriceRowData? buildListingCardPriceRow({
  required num? price,
  required String? currency,
  required bool availableByOrder,
  required bool orderListingsEnabled,
  required String Function(String aznWithSymbol) approxAzn,
  String? onRequestLabel,
}) {
  if (price == null) {
    return onRequestLabel == null
        ? null
        : ListingCardPriceRowData(primaryLabel: onRequestLabel);
  }

  final foreign = isForeignCurrency(currency);
  final approx = foreign || (orderListingsEnabled && availableByOrder);

  if (approx) {
    final azn = foreign ? (foreignToAzn(price, currency) ?? price) : price;
    return ListingCardPriceRowData(
      foreignAmount: foreign ? formatListingCardDigits(price) : null,
      foreignCurrency: foreign ? currency?.toUpperCase() : null,
      primaryLabel: approxAzn(formatListingCardAzn(azn)),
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
