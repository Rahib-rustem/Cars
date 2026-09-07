/// The subset of [DealerProfile] a directory grid item (`DealerGridCard`)
/// shows. Includes `description`/`coverPhotoUrl` even though those were
/// originally dropped as "detail-only" — the grid card shows both now
/// (2026-09-05, user: cover/description-visible card redesign).
final class DealerSummary {
  const DealerSummary({
    required this.id,
    required this.companyName,
    required this.slug,
    this.businessType,
    this.tagline,
    this.description,
    this.logoUrl,
    this.coverPhotoUrl,
    this.address,
    this.city,
    this.verified = false,
    this.officialRepresentative = false,
    this.activeListingCount = 0,
  });

  final int id;
  final String companyName;
  final String slug;
  final String? businessType;
  final String? tagline;
  final String? description;
  final String? logoUrl;
  final String? coverPhotoUrl;
  final String? address;
  final String? city;
  final bool verified;
  final bool officialRepresentative;
  final int activeListingCount;
}
