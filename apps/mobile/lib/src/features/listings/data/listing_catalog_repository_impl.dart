import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_catalog_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_profile.dart';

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

  @override
  Future<Result<List<ListingCatalogOption>>> getColors() => _load(
    () async => (await _remote.getMeta()).colors ?? const [],
    (item) => (id: item.id, name: item.name),
  );

  @override
  Future<Result<ListingVehicleProfile>> getProfile(
    ListingVehicleProfileQuery query,
  ) async {
    try {
      final source = await _remote.getProfile(query);
      return Success(
        ListingVehicleProfile(
          years: [...?source.years]
            ..sort((left, right) => right.compareTo(left)),
          generations: _validOptions(
            source.generations,
            (item) => (id: item.id, name: item.name),
          ),
          categories: _validOptions(
            source.categories,
            (item) => (id: item.id, name: item.name),
          ),
          fuelTypes: _validOptions(
            source.fuelTypes,
            (item) => (id: item.id, name: item.name),
          ),
          gears: _validOptions(
            source.gears,
            (item) => (id: item.id, name: item.name),
          ),
          transmissions: _validOptions(
            source.transmissions,
            (item) => (id: item.id, name: item.name),
          ),
          modifications: _validOptions(
            source.modifications,
            (item) => (id: item.id, name: item.label ?? item.optionName),
          ),
        ),
      );
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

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

  List<ListingCatalogOption> _validOptions<T>(
    List<T>? source,
    ({String? id, String? name}) Function(T item) fields,
  ) {
    final options = <ListingCatalogOption>[];
    for (final item in source ?? <T>[]) {
      final value = fields(item);
      final id = value.id?.trim();
      final name = value.name?.trim();
      if (id == null || id.isEmpty || name == null || name.isEmpty) continue;
      options.add(ListingCatalogOption(id: id, name: name));
    }
    return options;
  }
}
