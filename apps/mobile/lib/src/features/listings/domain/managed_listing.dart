import 'package:avtoline_mobile/src/features/dashboard/domain/listing_stats.dart';

enum ManagedListingStatus {
  /// A dealer's bulk-import draft — owner-only until published with photos.
  draft,
  pendingReview,
  active,
  sold,
  rejected,
  archived,
  expired,
}

final class ManagedListing {
  const ManagedListing({
    required this.id,
    required this.make,
    required this.model,
    required this.status,
    this.year,
    this.price,
    this.currency,
    this.primaryImageUrl,
    this.rejectionReason,
    this.createdAt,
    this.bumpedAt,
    this.stats30d,
    this.createdByName,
    this.marketPrice,
  });

  final int id;
  final String make;
  final String model;
  final ManagedListingStatus status;
  final int? year;
  final num? price;
  final String? currency;
  final String? primaryImageUrl;
  final String? rejectionReason;
  final DateTime? createdAt;
  final DateTime? bumpedAt;

  /// Dealer listings only: the last 30 days' activity.
  final ListingStatsTotals? stats30d;

  /// Salon with a team: who created it.
  final String? createdByName;

  /// Dealer's live listings only, and only with enough similar listings.
  final ListingMarketPrice? marketPrice;

  String get title =>
      [make, model].where((value) => value.isNotEmpty).join(' ');

  /// Free, owner-only "push to top" — once per rolling 24h since whichever is
  /// later: creation, or the last bump. Mirrors web's
  /// `getListingBumpEligibility` and the backend's `CarService#bumpListing`.
  static const bumpCooldown = Duration(hours: 24);

  /// An expired listing comes back with the same bump (backend
  /// `CarService#bumpListing`) — "reactivate" on web.
  bool get bumpEligible =>
      (status == ManagedListingStatus.active ||
          status == ManagedListingStatus.expired) &&
      createdAt != null &&
      DateTime.now().isAfter(nextBumpEligibleAt);

  DateTime get nextBumpEligibleAt =>
      (bumpedAt ?? createdAt ?? DateTime.now()).add(bumpCooldown);
}

/// Where a live listing's price sits against the median of similar live
/// listings (±10%) — backend `MarketPriceService`.
enum MarketPosition { below, market, above }

final class ListingMarketPrice {
  const ListingMarketPrice({
    required this.position,
    required this.median,
    required this.comparableCount,
    this.currency,
  });

  final MarketPosition position;
  final num median;
  final int comparableCount;
  final String? currency;
}
