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

  String get title =>
      [make, model].where((value) => value.isNotEmpty).join(' ');

  /// Free, owner-only "push to top" — once per rolling 24h since whichever is
  /// later: creation, or the last bump. Mirrors web's
  /// `getListingBumpEligibility` and the backend's `CarService#bumpListing`.
  static const bumpCooldown = Duration(hours: 24);

  bool get bumpEligible =>
      status == ManagedListingStatus.active &&
      createdAt != null &&
      DateTime.now().isAfter(nextBumpEligibleAt);

  DateTime get nextBumpEligibleAt =>
      (bumpedAt ?? createdAt ?? DateTime.now()).add(bumpCooldown);
}
