import '../../../core/result/result.dart';
import 'catalog_filter.dart';
import 'catalog_listing.dart';
import 'catalog_page.dart';

abstract interface class CatalogRepository {
  Future<Result<CatalogPage>> getListings({
    CatalogFilter filter = const CatalogFilter(),
    int page = 0,
    int size = 20,
  });

  Future<Result<CatalogListing>> getListing(int id);
}
