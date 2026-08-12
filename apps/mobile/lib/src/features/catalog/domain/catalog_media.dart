enum CatalogMediaType { image, video }

final class CatalogMedia {
  const CatalogMedia({
    required this.id,
    required this.url,
    required this.type,
    required this.isPrimary,
    required this.displayOrder,
    this.width,
    this.height,
  });

  final int id;
  final String url;
  final CatalogMediaType type;
  final bool isPrimary;
  final int displayOrder;
  final int? width;
  final int? height;
}
