enum ListingCurrency { azn, usd, eur }

enum ListingMileageUnit { km, mi }

enum ListingCondition { newVehicle, used, certifiedPreOwned }

final class ListingCommercialDetails {
  const ListingCommercialDetails({
    this.price = '',
    this.currency = ListingCurrency.azn,
    this.mileage = '',
    this.mileageUnit = ListingMileageUnit.km,
    this.condition,
    this.availableByOrder = false,
  });

  final String price;
  final ListingCurrency currency;
  final String mileage;
  final ListingMileageUnit mileageUnit;
  final ListingCondition? condition;
  final bool availableByOrder;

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
  }) => ListingCommercialDetails(
    price: price ?? this.price,
    currency: currency ?? this.currency,
    mileage: mileage ?? this.mileage,
    mileageUnit: mileageUnit ?? this.mileageUnit,
    condition: condition ?? this.condition,
    availableByOrder: availableByOrder ?? this.availableByOrder,
  );

  Map<String, Object?> toJson() => {
    'price': price,
    'currency': currency.name,
    'mileage': mileage,
    'mileageUnit': mileageUnit.name,
    'condition': condition?.name,
    'availableByOrder': availableByOrder,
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
      );
}
