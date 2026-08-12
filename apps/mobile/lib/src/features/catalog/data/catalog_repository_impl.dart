import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import '../../../core/errors/failure_mapper.dart';
import '../../../core/result/result.dart';
import '../domain/catalog_filter.dart';
import '../domain/catalog_listing.dart';
import '../domain/catalog_page.dart';
import '../domain/catalog_repository.dart';
import 'catalog_remote_data_source.dart';

final class CatalogRepositoryImpl implements CatalogRepository {
  const CatalogRepositoryImpl(this._remote, this._failureMapper);

  final CatalogRemoteDataSource _remote;
  final FailureMapper _failureMapper;

  @override
  Future<Result<CatalogPage>> getListings({
    CatalogFilter filter = const CatalogFilter(),
    int page = 0,
    int size = 20,
  }) async {
    try {
      final response = await _remote.getListings(
        filter: filter,
        page: page,
        size: size,
      );
      return Success(
        CatalogPage(
          items: (response.items ?? const []).map(_mapListing).toList(),
          page: response.page ?? page,
          totalPages: response.totalPages ?? 0,
          totalItems: response.totalItems ?? 0,
          hasNextPage: response.hasNextPage ?? false,
        ),
      );
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<CatalogListing>> getListing(int id) async {
    try {
      return Success(_mapListing(await _remote.getListing(id)));
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  CatalogListing _mapListing(MobileCatalogListingResponse source) {
    final id = source.id;
    if (id == null) throw const FormatException('Listing id is missing');
    return CatalogListing(
      id: id,
      make: source.make?.trim() ?? '',
      model: source.model?.trim() ?? '',
      year: source.year,
      price: source.price,
      currency: source.priceCurrency?.value,
      mileage: source.mileage,
      location: source.location,
      primaryImageUrl: source.primaryImageUrl,
      dealerName: source.dealerName,
      slug: source.slug,
      description: source.description,
    );
  }
}
