final class VehicleOption {
  const VehicleOption({
    required this.id,
    required this.name,
    this.logoUrl,
    this.featured = false,
  });

  final String id;
  final String name;
  final String? logoUrl;

  /// A make marked "popular", or a model marked "suggested" by the
  /// backend — the most common ones in the Azerbaijan market, same flag
  /// the create-listing picker already uses to show these first.
  final bool featured;

  @override
  bool operator ==(Object other) =>
      other is VehicleOption &&
      other.id == id &&
      other.name == name &&
      other.logoUrl == logoUrl &&
      other.featured == featured;

  @override
  int get hashCode => Object.hash(id, name, logoUrl, featured);
}
