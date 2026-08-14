final class ListingCatalogOption {
  const ListingCatalogOption({
    required this.id,
    required this.name,
    this.logoUrl,
    this.hex,
    this.iconUrl,
    this.photoUrl,
    this.featured = false,
  });

  final String id;
  final String name;

  /// Brand logo, when the option is a vehicle make.
  final String? logoUrl;

  /// Swatch color, when the option is a paint color (e.g. `#1A1A1A`).
  final String? hex;

  /// Small icon, when the option is a body type / category.
  final String? iconUrl;

  /// A real photo of this specific generation, when the option is a
  /// vehicle generation.
  final String? photoUrl;

  /// A make marked "popular", or a model marked "suggested" by the
  /// backend — the subset a curated picker (see [ListingOptionGrid])
  /// shows by default, before "show all" is tapped.
  final bool featured;

  @override
  bool operator ==(Object other) =>
      other is ListingCatalogOption &&
      other.id == id &&
      other.name == name &&
      other.logoUrl == logoUrl &&
      other.hex == hex &&
      other.iconUrl == iconUrl &&
      other.photoUrl == photoUrl &&
      other.featured == featured;

  @override
  int get hashCode =>
      Object.hash(id, name, logoUrl, hex, iconUrl, photoUrl, featured);
}
