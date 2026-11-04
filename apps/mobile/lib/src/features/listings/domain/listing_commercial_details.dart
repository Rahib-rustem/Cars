import 'package:avtoline_mobile/src/core/money/usd_azn.dart';

enum ListingCurrency { azn, usd, eur }

enum ListingMileageUnit { km, mi }

enum ListingCondition { newVehicle, used, certifiedPreOwned }

const Object _unset = Object();

final class ListingCommercialDetails {
  const ListingCommercialDetails({
    this.price = '',
    this.currency = ListingCurrency.azn,
    this.mileage = '',
    this.mileageUnit = ListingMileageUnit.km,
    this.condition,
    this.availableByOrder = false,
    this.customsIncluded,
    this.bakuDeliveryPrice = '',
    this.bakuDeliveryCurrency = ListingCurrency.usd,
    this.barterPossible = false,
    this.creditAvailable = false,
  });

  final String price;
  final ListingCurrency currency;
  final String mileage;
  final ListingMileageUnit mileageUnit;
  final ListingCondition? condition;
  final bool availableByOrder;
  final bool? customsIncluded;

  /// By-order, customs included: price delivered to Baku before customs
  /// ("Bakı təhvili"), optional — buyers then see customs = price − this.
  final String bakuDeliveryPrice;
  final ListingCurrency bakuDeliveryCurrency;
  final bool barterPossible;
  final bool creditAvailable;

  bool get isValid {
    final parsedPrice = double.tryParse(price.replaceAll(',', '.'));
    final parsedMileage = int.tryParse(mileage);
    if (availableByOrder && customsIncluded == null) return false;
    if (bakuDeliveryAbovePrice) return false;
    return parsedPrice != null &&
        parsedPrice > 0 &&
        parsedMileage != null &&
        parsedMileage >= 0 &&
        condition != null;
  }

  /// The delivered price sent with a by-order, customs-included listing; null
  /// otherwise or when empty — same rule as web's `bakuDeliveryOf`.
  double? get bakuDelivery {
    if (!availableByOrder || customsIncluded != true) return null;
    final parsed = double.tryParse(bakuDeliveryPrice.replaceAll(',', '.'));
    return parsed != null && parsed > 0 ? parsed : null;
  }

  /// Customs would be negative — the server refuses it
  /// (LISTING_ORDER_DELIVERY_ABOVE_PRICE).
  bool get bakuDeliveryAbovePrice {
    final delivery = bakuDelivery;
    final parsedPrice = double.tryParse(price.replaceAll(',', '.'));
    if (delivery == null || parsedPrice == null || parsedPrice <= 0) {
      return false;
    }
    return toAzn(delivery, bakuDeliveryCurrency) > toAzn(parsedPrice, currency);
  }

  /// Customs = price − delivered price, AZN; null when there is nothing to show.
  num? get customsFromDelivery {
    final delivery = bakuDelivery;
    final parsedPrice = double.tryParse(price.replaceAll(',', '.'));
    if (delivery == null || parsedPrice == null || bakuDeliveryAbovePrice) {
      return null;
    }
    return toAzn(parsedPrice, currency) - toAzn(delivery, bakuDeliveryCurrency);
  }

  static num toAzn(num amount, ListingCurrency currency) =>
      foreignToAzn(amount, currency.name) ?? amount;

  ListingCommercialDetails copyWith({
    String? price,
    ListingCurrency? currency,
    String? mileage,
    ListingMileageUnit? mileageUnit,
    ListingCondition? condition,
    bool? availableByOrder,
    Object? customsIncluded = _unset,
    String? bakuDeliveryPrice,
    ListingCurrency? bakuDeliveryCurrency,
    bool? barterPossible,
    bool? creditAvailable,
  }) => ListingCommercialDetails(
    price: price ?? this.price,
    currency: currency ?? this.currency,
    mileage: mileage ?? this.mileage,
    mileageUnit: mileageUnit ?? this.mileageUnit,
    condition: condition ?? this.condition,
    availableByOrder: availableByOrder ?? this.availableByOrder,
    customsIncluded: identical(customsIncluded, _unset)
        ? this.customsIncluded
        : customsIncluded as bool?,
    bakuDeliveryPrice: bakuDeliveryPrice ?? this.bakuDeliveryPrice,
    bakuDeliveryCurrency: bakuDeliveryCurrency ?? this.bakuDeliveryCurrency,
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
    'customsIncluded': customsIncluded,
    'bakuDeliveryPrice': bakuDeliveryPrice,
    'bakuDeliveryCurrency': bakuDeliveryCurrency.name,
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
        customsIncluded: json['customsIncluded'] as bool?,
        bakuDeliveryPrice: json['bakuDeliveryPrice'] as String? ?? '',
        bakuDeliveryCurrency: ListingCurrency.values.byName(
          json['bakuDeliveryCurrency'] as String? ?? ListingCurrency.usd.name,
        ),
        barterPossible: json['barterPossible'] as bool? ?? false,
        creditAvailable: json['creditAvailable'] as bool? ?? false,
      );
}
