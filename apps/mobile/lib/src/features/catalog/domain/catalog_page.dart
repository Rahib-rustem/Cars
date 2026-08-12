import 'package:avtoline_mobile/src/features/catalog/domain/catalog_listing.dart';

final class CatalogPage {
  const CatalogPage({
    required this.items,
    required this.page,
    required this.totalPages,
    required this.totalItems,
    required this.hasNextPage,
  });

  final List<CatalogListing> items;
  final int page;
  final int totalPages;
  final int totalItems;
  final bool hasNextPage;
}
