final class DealerProfile {
  const DealerProfile({
    required this.id,
    required this.companyName,
    required this.slug,
    this.businessType,
    this.description,
    this.tagline,
    this.logoUrl,
    this.coverPhotoUrl,
    this.address,
    this.city,
    this.country,
    this.phone,
    this.whatsapp,
    this.workingHours,
    this.verified = false,
    this.officialRepresentative = false,
    this.activeListingCount = 0,
  });

  final int id;
  final String companyName;
  final String slug;
  final String? businessType;
  final String? description;
  final String? tagline;
  final String? logoUrl;
  final String? coverPhotoUrl;
  final String? address;
  final String? city;
  final String? country;
  final String? phone;
  final String? whatsapp;
  final String? workingHours;
  final bool verified;
  final bool officialRepresentative;
  final int activeListingCount;

  /// An importer has no physical showroom — an address/hours header would
  /// be misleading for them, matching web's businessType-aware labeling.
  bool get isImporter => businessType == 'IMPORTER';
}
