/// The subset of [DealerProfile] a directory grid item shows — same shape
/// [DealerInfoCard] already renders on a listing's detail page, so the
/// directory reuses that exact widget instead of a bespoke one.
final class DealerSummary {
  const DealerSummary({
    required this.id,
    required this.companyName,
    required this.slug,
    this.businessType,
    this.tagline,
    this.logoUrl,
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
  final String? logoUrl;
  final String? address;
  final String? city;
  final bool verified;
  final bool officialRepresentative;
  final int activeListingCount;
}
