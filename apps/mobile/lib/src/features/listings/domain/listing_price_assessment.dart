import 'package:avtoline_mobile/src/features/listings/domain/listing_commercial_details.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';

/// The server's advisory answer to "is this price normal for comparable
/// listings?" — the same service and answer as web's create/edit form
/// (POST /api/cars/price-assessment ↔ /api/mobile/v1/listings/price-assessment).
final class ListingPriceAssessment {
  const ListingPriceAssessment({
    required this.available,
    required this.outlier,
    this.lowerBound,
    this.upperBound,
    this.currency,
  });

  final bool available;
  final bool outlier;
  final num? lowerBound;
  final num? upperBound;
  final String? currency;

  /// Web's PriceOutlierWarning condition, exactly.
  bool get showsWarning =>
      available &&
      outlier &&
      lowerBound != null &&
      upperBound != null &&
      (currency?.isNotEmpty ?? false);
}

/// What the check is asked about — built from the draft with web's rules
/// (usePriceAssessment): nothing until make, model, year and a positive
/// price are there; condition is derived from mileage like web's
/// deriveConditionFromMileage (empty/invalid → USED, 0 → NEW).
final class ListingPriceAssessmentQuery {
  const ListingPriceAssessmentQuery({
    required this.make,
    required this.model,
    required this.year,
    required this.price,
    required this.currency,
    required this.isNew,
    required this.location,
    required this.hasHit,
    required this.painted,
    required this.forParts,
  });

  final String make;
  final String model;
  final int year;
  final double price;
  final ListingCurrency currency;
  final bool isNew;
  final String location;
  final bool hasHit;
  final bool painted;
  final bool forParts;

  static ListingPriceAssessmentQuery? fromDraft(ListingDraft draft) {
    final make = draft.makeName?.trim() ?? '';
    final model = draft.modelName?.trim() ?? '';
    final price = double.tryParse(draft.commercial.price.replaceAll(',', '.'));
    if (make.isEmpty ||
        model.isEmpty ||
        draft.year == null ||
        price == null ||
        !price.isFinite ||
        price <= 0) {
      return null;
    }
    final mileage = draft.commercial.mileage.trim();
    final km = num.tryParse(mileage);
    return ListingPriceAssessmentQuery(
      make: make,
      model: model,
      year: draft.year!,
      price: price,
      currency: draft.commercial.currency,
      isNew: mileage.isNotEmpty && km != null && km == 0,
      location: draft.contact.location.trim(),
      hasHit: draft.disclosure.hasHit,
      painted: draft.disclosure.painted,
      forParts: draft.disclosure.forParts,
    );
  }

  @override
  bool operator ==(Object other) =>
      other is ListingPriceAssessmentQuery &&
      other.make == make &&
      other.model == model &&
      other.year == year &&
      other.price == price &&
      other.currency == currency &&
      other.isNew == isNew &&
      other.location == location &&
      other.hasHit == hasHit &&
      other.painted == painted &&
      other.forParts == forParts;

  @override
  int get hashCode => Object.hash(
    make,
    model,
    year,
    price,
    currency,
    isNew,
    location,
    hasHit,
    painted,
    forParts,
  );
}

/// Web's formatPrice from @cars/shared: digits grouped with a non-breaking
/// space, then the currency code ("60 000 AZN").
String formatListingPriceLikeWeb(num value, String currency) {
  final n = value.round();
  final digits = n.abs().toString().replaceAllMapped(
    RegExp(r'\B(?=(\d{3})+(?!\d))'),
    (_) => ' ',
  );
  return '${n < 0 ? '-' : ''}$digits $currency';
}
