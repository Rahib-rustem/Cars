import 'package:avtoline_mobile/src/features/catalog/domain/catalog_media.dart';

final class CatalogDetail {
  const CatalogDetail({
    required this.id,
    required this.make,
    required this.model,
    required this.media,
    this.year,
    this.price,
    this.currency,
    this.mileage,
    this.mileageUnit,
    this.color,
    this.fuelType,
    this.transmission,
    this.condition,
    this.bodyType,
    this.engineSize,
    this.horsepower,
    this.doors,
    this.seats,
    this.drivetrain,
    this.marketId,
    this.marketName,
    this.extras = const [],
    this.hasHit = false,
    this.painted = false,
    this.forParts = false,
    this.vinVerified = false,
    this.availableByOrder = false,
    this.customsIncluded,
    this.bakuDeliveryPrice,
    this.bakuDeliveryCurrency,
    this.customsDutyEstimate,
    this.creditAvailable = false,
    this.barterPossible = false,
    this.sellerType,
    this.viewCount,
    this.createdAt,
    this.location,
    this.description,
    this.dealerName,
    this.dealerSlug,
    this.dealerVerified = false,
    this.dealerOfficialRepresentative = false,
    this.isOfficial = false,
    this.hasShowroom = false,
    this.contactName,
    this.ownerName,
    this.ownerCreatedAt,
    this.ownerActiveListingCount,
    this.slug,
    this.status,
  });

  final int id;
  final String make;
  final String model;
  final List<CatalogMedia> media;
  final int? year;
  final num? price;
  final String? currency;
  final int? mileage;
  final String? mileageUnit;
  final String? color;
  final String? fuelType;
  final String? transmission;
  final String? condition;
  final String? bodyType;
  final int? engineSize;
  final int? horsepower;
  final int? doors;
  final int? seats;
  final String? drivetrain;
  final String? marketId;
  final String? marketName;
  final List<String> extras;
  final bool hasHit;
  final bool painted;
  final bool forParts;
  final bool vinVerified;
  final bool availableByOrder;
  final bool? customsIncluded;

  /// By-order, customs included: price delivered to Baku before customs.
  final num? bakuDeliveryPrice;
  final String? bakuDeliveryCurrency;

  /// By-order, customs not included: the server's AZN customs estimate.
  final num? customsDutyEstimate;
  final bool creditAvailable;
  final bool barterPossible;
  final String? sellerType;
  final int? viewCount;
  final DateTime? createdAt;
  final String? location;
  final String? description;
  final String? dealerName;
  final String? dealerSlug;
  final bool dealerVerified;
  final bool dealerOfficialRepresentative;
  final bool isOfficial;
  final bool hasShowroom;
  final String? contactName;
  final String? ownerName;
  final DateTime? ownerCreatedAt;
  final int? ownerActiveListingCount;
  final String? slug;
  final String? status;

  /// Only ACTIVE and SOLD listings are ever returned by the public catalog
  /// endpoints — a pending/rejected/archived listing simply isn't visible
  /// here, so this is the one status distinction the detail page needs.
  bool get isSold => status == 'SOLD';

  String get title =>
      [make, model].where((value) => value.isNotEmpty).join(' ');

  /// Mirrors web's resolveSellerName: a dealer's full company name always
  /// wins (never trimmed to a first name); otherwise fall back to the
  /// private seller's contact/owner name, first name only — the null case
  /// (nothing at all) is left for the caller to fill with a localized
  /// generic "private seller" label, since domain models don't own l10n.
  String? get sellerDisplayName {
    if (dealerName?.trim().isNotEmpty ?? false) return dealerName!.trim();
    if (contactName?.trim().isNotEmpty ?? false) {
      return _firstNameOnly(contactName!);
    }
    if (ownerName?.trim().isNotEmpty ?? false) {
      return _firstNameOnly(ownerName!);
    }
    return null;
  }

  static String _firstNameOnly(String fullName) =>
      fullName.trim().split(RegExp(r'\s+')).first;
}
