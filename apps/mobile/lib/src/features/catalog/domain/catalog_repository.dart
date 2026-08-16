import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_meta.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';

abstract interface class CatalogRepository {
  Future<Result<CatalogPage>> getListings({
    CatalogFilter filter = const CatalogFilter(),
    int page = 0,
    int size = 20,
  });

  Future<Result<CatalogDetail>> getListing(int id);

  Future<Result<String>> revealContactPhone(int id);

  Future<Result<List<VehicleOption>>> getMakes();

  Future<Result<List<VehicleOption>>> getModels(String makeId);

  Future<Result<CatalogMeta>> getMeta();
}
