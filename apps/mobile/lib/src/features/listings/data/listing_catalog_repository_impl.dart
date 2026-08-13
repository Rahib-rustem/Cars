import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_catalog_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_repository.dart';

final class ListingCatalogRepositoryImpl implements ListingCatalogRepository {
  const ListingCatalogRepositoryImpl(this._remote, this._failureMapper);

  final ListingCatalogRemoteDataSource _remote;
  final FailureMapper _failureMapper;

  @override
  Future<Result<List<ListingCatalogOption>>> getMakes() =>
      _load(_remote.getMakes, (item) => (id: item.id, name: item.name));

  @override
  Future<Result<List<ListingCatalogOption>>> getModels(String makeId) => _load(
    () => _remote.getModels(makeId),
    (item) => (id: item.id, name: item.name),
  );

  Future<Result<List<ListingCatalogOption>>> _load<T>(
    Future<List<T>> Function() request,
    ({String? id, String? name}) Function(T item) fields,
  ) async {
    try {
      final options = <ListingCatalogOption>[];
      for (final item in await request()) {
        final value = fields(item);
        final id = value.id?.trim();
        final name = value.name?.trim();
        if (id == null || id.isEmpty || name == null || name.isEmpty) continue;
        options.add(ListingCatalogOption(id: id, name: name));
      }
      return Success(options);
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }
}
