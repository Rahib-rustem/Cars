import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_value_mapper.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_commercial_details.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';

/// The system's customs estimate for a by-order listing while the form is
/// filled in — the same server answer as web's form (POST /api/customs/preview
/// ↔ /api/mobile/v1/listings/customs-preview). Display-only: buyers see the
/// figure recomputed on the server after save.
final class ListingCustomsPreview {
  const ListingCustomsPreview({required this.totalAzn});

  final num totalAzn;
}

/// Why there is no figure yet — drives the form's one-line status.
enum ListingCustomsPreviewStatus { needsSpecs, loading, ready, unavailable }

/// What the estimate is asked about — web's useCustomsDutyPreview rules:
/// nothing until year, fuel type, a positive price and (unless electric) the
/// engine size are there. engineSizeCc is cc, like the create request.
final class ListingCustomsQuery {
  const ListingCustomsQuery({
    required this.fuelType,
    required this.engineSizeCc,
    required this.year,
    required this.price,
    required this.currency,
    required this.origin,
  });

  /// The API fuel value, e.g. GASOLINE.
  final String fuelType;
  final int? engineSizeCc;
  final int year;
  final double price;
  final ListingCurrency currency;
  final ListingCustomsOrigin origin;

  /// Null when the listing is not by-order or a field is still missing.
  static ListingCustomsQuery? fromDraft(ListingDraft draft) {
    final commercial = draft.commercial;
    if (!commercial.availableByOrder) return null;
    final fuel = mapListingFuelType(draft.vehicle.fuelTypeName)?.value;
    final price = double.tryParse(commercial.price.replaceAll(',', '.'));
    final liters = double.tryParse(
      draft.vehicle.engineSize.trim().replaceAll(',', '.'),
    );
    final engineCc = liters == null || liters <= 0
        ? null
        : (liters * 1000).round();
    if (fuel == null ||
        draft.year == null ||
        price == null ||
        !price.isFinite ||
        price <= 0 ||
        (engineCc == null && fuel != 'ELECTRIC')) {
      return null;
    }
    return ListingCustomsQuery(
      fuelType: fuel,
      engineSizeCc: engineCc,
      year: draft.year!,
      price: price,
      currency: commercial.currency,
      origin: commercial.customsOrigin,
    );
  }

  @override
  bool operator ==(Object other) =>
      other is ListingCustomsQuery &&
      other.fuelType == fuelType &&
      other.engineSizeCc == engineSizeCc &&
      other.year == year &&
      other.price == price &&
      other.currency == currency &&
      other.origin == origin;

  @override
  int get hashCode =>
      Object.hash(fuelType, engineSizeCc, year, price, currency, origin);
}
