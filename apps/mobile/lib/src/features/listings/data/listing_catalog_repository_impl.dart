import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/data/body_category_icons.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_catalog_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_profile.dart';

typedef _OptionFields = ({
  String? id,
  String? name,
  String? logoUrl,
  String? hex,
  String? iconUrl,
  String? photoUrl,
});

final class ListingCatalogRepositoryImpl implements ListingCatalogRepository {
  const ListingCatalogRepositoryImpl(this._remote, this._failureMapper);

  final ListingCatalogRemoteDataSource _remote;
  final FailureMapper _failureMapper;

  @override
  Future<Result<List<ListingCatalogOption>>> getMakes({String? search}) =>
      _load(
        () => _remote.getMakes(search: search),
        (item) => (
          id: item.id,
          name: item.name,
          logoUrl: item.logoUrl,
          hex: null,
          iconUrl: null,
          photoUrl: null,
        ),
      );

  @override
  Future<Result<ListingCatalogGroupedOptions>> getMakesGrouped() async {
    try {
      final data = await _remote.getMakesGrouped();
      return Success((
        popular: _validOptions(data.popular, _makeFields),
        other: _validOptions(data.other, _makeFields),
      ));
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  _OptionFields _makeFields(VehicleMakeResponse item) => (
    id: item.id,
    name: item.name,
    logoUrl: item.logoUrl,
    hex: null,
    iconUrl: null,
    photoUrl: null,
  );

  @override
  Future<Result<List<ListingCatalogOption>>> getModels(String makeId) async {
    // Not routed through `_load`/`_OptionFields` like the others: models
    // carry a `suggested` flag (which options a curated picker shows by
    // default — see `ListingOptionGrid`) that no other option kind has.
    try {
      final options = <ListingCatalogOption>[];
      for (final item in await _remote.getModels(makeId)) {
        final id = item.id?.trim();
        final name = item.name?.trim();
        if (id == null || id.isEmpty || name == null || name.isEmpty) continue;
        options.add(
          ListingCatalogOption(
            id: id,
            name: name,
            featured: item.suggested ?? false,
            memberModels: [...?item.memberModels],
          ),
        );
      }
      return Success(options);
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<List<ListingCatalogOption>>> getColors() => _load(
    () async => (await _remote.getMeta()).colors ?? const [],
    (item) => (
      id: item.id,
      name: item.name,
      logoUrl: null,
      hex: item.hex,
      iconUrl: null,
      photoUrl: null,
    ),
  );

  @override
  Future<Result<List<ListingCatalogOption>>> getMarkets() => _load(
    () async => (await _remote.getMeta()).markets ?? const [],
    (item) => (
      id: item.id,
      name: item.name,
      logoUrl: null,
      hex: null,
      iconUrl: item.iconUrl,
      photoUrl: null,
    ),
  );

  @override
  Future<Result<List<ListingCatalogOption>>> getExtras() => _load(
    () async => (await _remote.getMeta()).extras ?? const [],
    (item) => (
      id: item.id,
      name: item.name,
      logoUrl: null,
      hex: null,
      iconUrl: item.iconUrl,
      photoUrl: null,
    ),
  );

  @override
  Future<Result<List<int>>> getEngineVolumes() async {
    try {
      final volumes = (await _remote.getMeta()).engineVolumes ?? const [];
      final unique = {...volumes}.toList()..sort();
      return Success(unique);
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<List<ListingCatalogOption>>> getCities({String? search}) =>
      _load(
        () => _remote.getCities(search: search),
        (item) => (
          id: item.id?.toString(),
          name: item.name,
          logoUrl: null,
          hex: null,
          iconUrl: null,
          photoUrl: null,
        ),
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
            (item) => (
              id: item.id,
              // "2024 – 2026, I Restaylinq 2" — the years and the name, as
              // web's GenerationPicker and the source's own form show it;
              // the bare name can't tell two same-named generations apart.
              name: [
                if ((item.yearsLabel ?? '').trim().isNotEmpty)
                  item.yearsLabel!.trim(),
                if ((item.name ?? '').trim().isNotEmpty) item.name!.trim(),
              ].join(', '),
              logoUrl: null,
              hex: null,
              iconUrl: null,
              // Prefer the thumbnail (lighter, made for grid tiles); fall
              // back to the full photo if that's all the backend has.
              photoUrl: item.thumbnailUrl ?? item.photoUrl,
            ),
          ),
          categories: _validOptions(
            source.categories,
            (item) => (
              id: item.id,
              name: item.name,
              logoUrl: null,
              hex: null,
              iconUrl: item.id == null
                  ? item.iconUrl
                  : resolveBodyCategoryIcon(item.id!, item.iconUrl),
              photoUrl: null,
            ),
          ),
          fuelTypes: _validOptions(
            source.fuelTypes,
            (item) => (
              id: item.id,
              name: item.name,
              logoUrl: null,
              hex: null,
              iconUrl: null,
              photoUrl: null,
            ),
          ),
          gears: _validOptions(
            source.gears,
            (item) => (
              id: item.id,
              name: item.name,
              logoUrl: null,
              hex: null,
              iconUrl: null,
              photoUrl: null,
            ),
          ),
          transmissions: _validOptions(
            source.transmissions,
            (item) => (
              id: item.id,
              name: item.name,
              logoUrl: null,
              hex: null,
              iconUrl: null,
              photoUrl: null,
            ),
          ),
          // Not routed through `_validOptions`/`_OptionFields` like the
          // others: a modification carries its own engine size/horsepower/
          // doors/seats (matches web's `mod.engineCapacityLiters`/
          // `mod.powerHp`/`mod.doors`/`mod.seats`) that no other option
          // kind has, used to auto-fill those free-entry fields the moment
          // a modification with real data is picked.
          modifications: [
            for (final item in source.modifications ?? const [])
              if ((item.id?.trim().isNotEmpty ?? false) &&
                  ((item.label ?? item.optionName)?.trim().isNotEmpty ?? false))
                ListingCatalogOption(
                  id: item.id!.trim(),
                  name: (item.label ?? item.optionName)!.trim(),
                  engineCapacityLiters: item.engineCapacityLiters,
                  powerHp: item.powerHp,
                  doors: item.doors,
                  seats: item.seats,
                  seatsOptions: [...?item.seatsOptions],
                ),
          ],
          // Valid seat counts for this vehicle — kept as raw ints (same
          // shape as [years]) and turned into picker options at the
          // widget layer, feeding the manual seats picker web also offers
          // alongside the modification's own auto-fill.
          seats: [...?source.seats],
        ),
      );
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  Future<Result<List<ListingCatalogOption>>> _load<T>(
    Future<List<T>> Function() request,
    _OptionFields Function(T item) fields,
  ) async {
    try {
      final options = <ListingCatalogOption>[];
      for (final item in await request()) {
        final value = fields(item);
        final id = value.id?.trim();
        final name = value.name?.trim();
        if (id == null || id.isEmpty || name == null || name.isEmpty) continue;
        options.add(
          ListingCatalogOption(
            id: id,
            name: name,
            logoUrl: value.logoUrl,
            hex: value.hex,
            iconUrl: value.iconUrl,
            photoUrl: value.photoUrl,
          ),
        );
      }
      return Success(options);
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  List<ListingCatalogOption> _validOptions<T>(
    List<T>? source,
    _OptionFields Function(T item) fields,
  ) {
    final options = <ListingCatalogOption>[];
    for (final item in source ?? <T>[]) {
      final value = fields(item);
      final id = value.id?.trim();
      final name = value.name?.trim();
      if (id == null || id.isEmpty || name == null || name.isEmpty) continue;
      options.add(
        ListingCatalogOption(
          id: id,
          name: name,
          logoUrl: value.logoUrl,
          hex: value.hex,
          iconUrl: value.iconUrl,
          photoUrl: value.photoUrl,
        ),
      );
    }
    return options;
  }
}
