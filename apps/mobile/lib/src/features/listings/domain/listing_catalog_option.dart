final class ListingCatalogOption {
  const ListingCatalogOption({required this.id, required this.name});

  final String id;
  final String name;

  @override
  bool operator ==(Object other) =>
      other is ListingCatalogOption && other.id == id && other.name == name;

  @override
  int get hashCode => Object.hash(id, name);
}
