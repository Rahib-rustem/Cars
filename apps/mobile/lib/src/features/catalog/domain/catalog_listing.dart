import 'package:avtoline_mobile/src/features/catalog/domain/catalog_config.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/order_price_breakdown.dart';

final class CatalogListing {
  const CatalogListing({
    required this.id,
    required this.make,
    required this.model,
    this.year,
    this.price,
    this.currency,
    this.mileage,
    this.location,
    this.primaryImageUrl,
    this.dealerName,
    this.slug,
    this.description,
    this.forParts = false,
    this.availableByOrder = false,
    this.customsIncluded,
    this.customsDutyEstimate,
    this.dealerVerified = false,
    this.hasShowroom = false,
    this.isOfficial = false,
    this.fuelType,
    this.transmission,
    this.creditAvailable = false,
    this.barterPossible = false,
    this.vinVerified = false,
    this.status,
    this.createdAt,
  });

  final int id;
  final String make;
  final String model;
  final int? year;
  final num? price;
  final String? currency;
  final int? mileage;
  final String? location;
  final String? primaryImageUrl;
  final String? dealerName;
  final String? slug;
  final String? description;
  final bool forParts;
  final bool availableByOrder;

  /// By-order only: whether customs is in the price.
  final bool? customsIncluded;

  /// By-order, customs not included: the server's customs estimate in AZN.
  final num? customsDutyEstimate;
  final bool dealerVerified;
  final bool hasShowroom;
  final bool isOfficial;
  final String? fuelType;
  final String? transmission;
  final bool creditAvailable;
  final bool barterPossible;
  final bool vinVerified;
  final String? status;
  final DateTime? createdAt;

  /// Card headline for a by-order listing without customs: ≈ price + estimate.
  num? get orderTotalAzn => OrderPriceBreakdown.of(
    availableByOrder: availableByOrder,
    price: price,
    currency: currency,
    customsIncluded: customsIncluded,
    bakuDeliveryPrice: null,
    bakuDeliveryCurrency: null,
    customsDutyEstimate: customsDutyEstimate,
  ).headlineTotalAzn;

  String get title =>
      [make, model].where((value) => value.isNotEmpty).join(' ');

  /// Mirrors web listing-badges — pass [CatalogConfig.effective*] at render time.
  bool showOfficialBadgeFor(CatalogConfig config) =>
      config.effectiveShowroomProgramEnabled && isOfficial && !availableByOrder;

  bool showSalonBadgeFor(CatalogConfig config) =>
      config.effectiveShowroomProgramEnabled &&
      !isOfficial &&
      hasShowroom &&
      !availableByOrder;

  bool showOrderBadgeFor(CatalogConfig config) =>
      config.effectiveOrderListingsEnabled && availableByOrder;

  /// Back-compat for tests — compile-time flags only.
  bool get showOfficialBadge =>
      showOfficialBadgeFor(const CatalogConfig.fallback());

  bool get showSalonBadge => showSalonBadgeFor(const CatalogConfig.fallback());

  bool get showOrderBadge => showOrderBadgeFor(const CatalogConfig.fallback());

  bool get isSold => status == 'SOLD';
}
