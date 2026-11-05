enum ListingCurrency { azn, usd, eur }

enum ListingMileageUnit { km, mi }

enum ListingCondition { newVehicle, used, certifiedPreOwned }

/// By-order: where the car is made in / shipped from — the dealer's only
/// customs input. Other countries (import duty applies) is the default.
enum ListingCustomsOrigin { other, freeTrade }

final class ListingCommercialDetails {
  const ListingCommercialDetails({
    this.price = '',
    this.currency = ListingCurrency.azn,
    this.mileage = '',
    this.mileageUnit = ListingMileageUnit.km,
    this.condition,
    this.availableByOrder = false,
    this.customsOrigin = ListingCustomsOrigin.other,
    this.barterPossible = false,
    this.creditAvailable = false,
  });

  final String price;
  final ListingCurrency currency;
  final String mileage;
  final ListingMileageUnit mileageUnit;
  final ListingCondition? condition;

  /// By-order: the price is the delivered-to-Baku price and the system
  /// computes customs (2026-11-04) — nothing else to ask the dealer.
  final bool availableByOrder;

  /// By-order: feeds the system's customs estimate.
  final ListingCustomsOrigin customsOrigin;
  final bool barterPossible;
  final bool creditAvailable;

  bool get isValid {
    final parsedPrice = double.tryParse(price.replaceAll(',', '.'));
    final parsedMileage = int.tryParse(mileage);
    return parsedPrice != null &&
        parsedPrice > 0 &&
        parsedMileage != null &&
        parsedMileage >= 0 &&
        condition != null;
  }

  ListingCommercialDetails copyWith({
    String? price,
    ListingCurrency? currency,
    String? mileage,
    ListingMileageUnit? mileageUnit,
    ListingCondition? condition,
    bool? availableByOrder,
    ListingCustomsOrigin? customsOrigin,
    bool? barterPossible,
    bool? creditAvailable,
  }) => ListingCommercialDetails(
    price: price ?? this.price,
    currency: currency ?? this.currency,
    mileage: mileage ?? this.mileage,
    mileageUnit: mileageUnit ?? this.mileageUnit,
    condition: condition ?? this.condition,
    availableByOrder: availableByOrder ?? this.availableByOrder,
    customsOrigin: customsOrigin ?? this.customsOrigin,
    barterPossible: barterPossible ?? this.barterPossible,
    creditAvailable: creditAvailable ?? this.creditAvailable,
  );

  Map<String, Object?> toJson() => {
    'price': price,
    'currency': currency.name,
    'mileage': mileage,
    'mileageUnit': mileageUnit.name,
    'condition': condition?.name,
    'availableByOrder': availableByOrder,
    'customsOrigin': customsOrigin.name,
    'barterPossible': barterPossible,
    'creditAvailable': creditAvailable,
  };

  factory ListingCommercialDetails.fromJson(Map<String, Object?> json) =>
      ListingCommercialDetails(
        price: json['price'] as String? ?? '',
        currency: ListingCurrency.values.byName(
          json['currency'] as String? ?? ListingCurrency.azn.name,
        ),
        mileage: json['mileage'] as String? ?? '',
        mileageUnit: ListingMileageUnit.values.byName(
          json['mileageUnit'] as String? ?? ListingMileageUnit.km.name,
        ),
        condition: switch (json['condition']) {
          final String value => ListingCondition.values.byName(value),
          _ => null,
        },
        availableByOrder: json['availableByOrder'] as bool? ?? false,
        customsOrigin:
            json['customsOrigin'] == ListingCustomsOrigin.freeTrade.name
            ? ListingCustomsOrigin.freeTrade
            : ListingCustomsOrigin.other,
        barterPossible: json['barterPossible'] as bool? ?? false,
        creditAvailable: json['creditAvailable'] as bool? ?? false,
      );
}
