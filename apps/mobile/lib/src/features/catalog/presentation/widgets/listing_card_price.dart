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

class ListingCardPriceRowData {
  const ListingCardPriceRowData({
    required this.primaryLabel,
    this.foreignLabel,
    this.isApprox = false,
  });

  final String? foreignLabel;
  final String primaryLabel;
  final bool isApprox;
}

/// Card/detail price row — foreign currency left, AZN right (dot-grouped digits).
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
      foreignLabel: foreign
          ? '${formatListingCardDigits(price)} ${currency ?? ''}'.trim()
          : null,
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
