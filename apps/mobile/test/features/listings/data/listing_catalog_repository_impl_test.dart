import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_catalog_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_catalog_repository_impl.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_profile.dart';

void main() {
  test('maps the server profile and rejects incomplete options', () async {
    final repository = ListingCatalogRepositoryImpl(
      _Remote(),
      const FailureMapper(),
    );

    final result = await repository.getProfile(
      const ListingVehicleProfileQuery(makeId: 'bmw', modelId: 'x5'),
    );

    final profile = (result as Success<ListingVehicleProfile>).value;
    expect(profile.years, [2025, 2024]);
    expect(profile.generations.single.name, 'G05');
    expect(profile.categories, isEmpty);
    expect(profile.modifications.single.name, 'xDrive40i');
  });

  test('a generation reads "<years>, <name>" — as web and the source\'s form '
      'show it, so two same-named generations stay distinguishable', () async {
    final repository = ListingCatalogRepositoryImpl(
      _RemoteWithGenerationYears(),
      const FailureMapper(),
    );

    final result = await repository.getProfile(
      const ListingVehicleProfileQuery(makeId: '1', modelId: '3605'),
    );

    final profile = (result as Success<ListingVehicleProfile>).value;
    expect(profile.generations.map((g) => g.name), [
      '2024 – 2026, I Restaylinq 2',
      '2022 – 2026, I Restaylinq',
    ]);
  });

  test('prefers the generation thumbnail over the full photo', () async {
    final repository = ListingCatalogRepositoryImpl(
      _Remote(),
      const FailureMapper(),
    );

    final result = await repository.getProfile(
      const ListingVehicleProfileQuery(makeId: 'bmw', modelId: 'x5'),
    );

    final profile = (result as Success<ListingVehicleProfile>).value;
    expect(
      profile.generations.single.photoUrl,
      'https://cdn.test/g05-thumb.jpg',
    );
  });

  test('maps the body-type category icon', () async {
    final repository = ListingCatalogRepositoryImpl(
      _RemoteWithCategoryIcon(),
      const FailureMapper(),
    );

    final result = await repository.getProfile(
      const ListingVehicleProfileQuery(makeId: 'bmw', modelId: 'x5'),
    );

    final profile = (result as Success<ListingVehicleProfile>).value;
    expect(profile.categories.single.iconUrl, 'https://cdn.test/suv.png');
  });

  test('maps the make logo', () async {
    final repository = ListingCatalogRepositoryImpl(
      _RemoteWithMakeLogo(),
      const FailureMapper(),
    );

    final result = await repository.getMakes();

    final makes = (result as Success<List<ListingCatalogOption>>).value;
    expect(makes.single.logoUrl, 'https://cdn.test/bmw.png');
  });

  test('maps a model group\'s own models, so a local search for «C 300» '
      'finds C-Class (2026-11-16)', () async {
    final repository = ListingCatalogRepositoryImpl(
      _RemoteWithModelGroup(),
      const FailureMapper(),
    );

    final result = await repository.getModels('4');

    final models = (result as Success<List<ListingCatalogOption>>).value;
    expect(models.first.memberModels, ['C 200', 'C 300 4MATIC']);
    expect(models.first.memberMatching('c 300'), 'C 300 4MATIC');
    expect(models.last.memberModels, isEmpty);
  });

  test('maps the color swatch hex', () async {
    final repository = ListingCatalogRepositoryImpl(
      _RemoteWithColorHex(),
      const FailureMapper(),
    );

    final result = await repository.getColors();

    final colors = (result as Success<List<ListingCatalogOption>>).value;
    expect(colors.single.hex, '#1A1A1A');
  });

  test('de-duplicates and sorts the engine-volume list from meta', () async {
    final repository = ListingCatalogRepositoryImpl(
      _RemoteWithEngineVolumes(),
      const FailureMapper(),
    );

    final result = await repository.getEngineVolumes();

    final volumes = (result as Success<List<int>>).value;
    expect(volumes, [1600, 2000, 2500]);
  });

  test('maps a modification\'s own engine size and horsepower, so the form '
      'can auto-fill the free-entry fields from it — the trim carries this '
      'data no other option kind has', () async {
    final repository = ListingCatalogRepositoryImpl(
      _RemoteWithModificationSpecs(),
      const FailureMapper(),
    );

    final result = await repository.getProfile(
      const ListingVehicleProfileQuery(makeId: 'bmw', modelId: 'x5'),
    );

    final profile = (result as Success<ListingVehicleProfile>).value;
    final modification = profile.modifications.single;
    expect(modification.name, 'xDrive40i');
    expect(modification.engineCapacityLiters, 3.0);
    expect(modification.powerHp, 340);
    expect(modification.doors, 4);
    expect(modification.seats, 5);
    // every seat count the source offers for this trim, not only the first
    expect(modification.seatsOptions, [5, 7]);
    // The profile's own valid seat counts (a plain option list, no
    // modification data attached) feed the manual seats picker.
    expect(profile.seats, [5, 7]);
  });

  test('a modification with no id or name is dropped, same as every other '
      'option kind', () async {
    final repository = ListingCatalogRepositoryImpl(
      _RemoteWithIncompleteModification(),
      const FailureMapper(),
    );

    final result = await repository.getProfile(
      const ListingVehicleProfileQuery(makeId: 'bmw', modelId: 'x5'),
    );

    final profile = (result as Success<ListingVehicleProfile>).value;
    expect(profile.modifications, isEmpty);
  });
}

final class _Remote implements ListingCatalogRemoteDataSource {
  @override
  Future<List<VehicleMakeResponse>> getMakes({String? search}) async =>
      const [];

  @override
  Future<VehicleMakesGroupedResponse> getMakesGrouped() async =>
      VehicleMakesGroupedResponse(popular: const [], other: const []);

  @override
  Future<List<VehiclePickerModelResponse>> getModels(String makeId) async =>
      const [];

  @override
  Future<VehicleMetaResponse> getMeta() async => VehicleMetaResponse();
  @override
  Future<List<CityResponse>> getCities({String? search}) async => const [];

  @override
  Future<VehicleModelProfileResponse> getProfile(
    ListingVehicleProfileQuery query,
  ) async {
    return VehicleModelProfileResponse(
      years: [2024, 2025],
      generations: [
        VehicleGenerationResponse(
          id: 'g05',
          name: 'G05',
          thumbnailUrl: 'https://cdn.test/g05-thumb.jpg',
          photoUrl: 'https://cdn.test/g05-full.jpg',
        ),
      ],
      categories: [VehicleOptionResponse(id: null, name: 'SUV')],
      modifications: [
        VehicleModificationResponse(id: '40i', label: 'xDrive40i'),
      ],
    );
  }
}

final class _RemoteWithCategoryIcon implements ListingCatalogRemoteDataSource {
  @override
  Future<List<VehicleMakeResponse>> getMakes({String? search}) async =>
      const [];

  @override
  Future<VehicleMakesGroupedResponse> getMakesGrouped() async =>
      VehicleMakesGroupedResponse(popular: const [], other: const []);

  @override
  Future<List<VehiclePickerModelResponse>> getModels(String makeId) async =>
      const [];

  @override
  Future<VehicleMetaResponse> getMeta() async => VehicleMetaResponse();
  @override
  Future<List<CityResponse>> getCities({String? search}) async => const [];

  @override
  Future<VehicleModelProfileResponse> getProfile(
    ListingVehicleProfileQuery query,
  ) async => VehicleModelProfileResponse(
    categories: [
      VehicleOptionResponse(
        id: 'suv',
        name: 'SUV',
        iconUrl: 'https://cdn.test/suv.png',
      ),
    ],
  );
}

final class _RemoteWithMakeLogo implements ListingCatalogRemoteDataSource {
  @override
  Future<List<VehicleMakeResponse>> getMakes({String? search}) async => [
    VehicleMakeResponse(
      id: 'bmw',
      name: 'BMW',
      logoUrl: 'https://cdn.test/bmw.png',
    ),
  ];

  @override
  Future<VehicleMakesGroupedResponse> getMakesGrouped() async =>
      VehicleMakesGroupedResponse(popular: const [], other: const []);

  @override
  Future<List<VehiclePickerModelResponse>> getModels(String makeId) async =>
      const [];

  @override
  Future<VehicleMetaResponse> getMeta() async => VehicleMetaResponse();
  @override
  Future<List<CityResponse>> getCities({String? search}) async => const [];

  @override
  Future<VehicleModelProfileResponse> getProfile(
    ListingVehicleProfileQuery query,
  ) async => VehicleModelProfileResponse();
}

final class _RemoteWithModelGroup implements ListingCatalogRemoteDataSource {
  @override
  Future<List<VehicleMakeResponse>> getMakes({String? search}) async =>
      const [];

  @override
  Future<VehicleMakesGroupedResponse> getMakesGrouped() async =>
      VehicleMakesGroupedResponse(popular: const [], other: const []);

  @override
  Future<List<VehiclePickerModelResponse>> getModels(String makeId) async => [
    VehiclePickerModelResponse(
      id: 'group-1',
      name: 'C-Class',
      series: true,
      memberModels: const ['C 200', 'C 300 4MATIC'],
    ),
    VehiclePickerModelResponse(id: '77', name: 'Vito', series: false),
  ];

  @override
  Future<VehicleMetaResponse> getMeta() async => VehicleMetaResponse();
  @override
  Future<List<CityResponse>> getCities({String? search}) async => const [];

  @override
  Future<VehicleModelProfileResponse> getProfile(
    ListingVehicleProfileQuery query,
  ) async => VehicleModelProfileResponse();
}

final class _RemoteWithColorHex implements ListingCatalogRemoteDataSource {
  @override
  Future<List<VehicleMakeResponse>> getMakes({String? search}) async =>
      const [];

  @override
  Future<VehicleMakesGroupedResponse> getMakesGrouped() async =>
      VehicleMakesGroupedResponse(popular: const [], other: const []);

  @override
  Future<List<VehiclePickerModelResponse>> getModels(String makeId) async =>
      const [];

  @override
  Future<VehicleMetaResponse> getMeta() async => VehicleMetaResponse(
    colors: [VehicleColorResponse(id: 'black', name: 'Qara', hex: '#1A1A1A')],
  );
  @override
  Future<List<CityResponse>> getCities({String? search}) async => const [];

  @override
  Future<VehicleModelProfileResponse> getProfile(
    ListingVehicleProfileQuery query,
  ) async => VehicleModelProfileResponse();
}

final class _RemoteWithEngineVolumes implements ListingCatalogRemoteDataSource {
  @override
  Future<List<VehicleMakeResponse>> getMakes({String? search}) async =>
      const [];

  @override
  Future<VehicleMakesGroupedResponse> getMakesGrouped() async =>
      VehicleMakesGroupedResponse(popular: const [], other: const []);

  @override
  Future<List<VehiclePickerModelResponse>> getModels(String makeId) async =>
      const [];

  // Duplicates and out-of-order on purpose — the repository is the one
  // that must de-dupe and sort, same as web's `[...new Set(engineVolumes)]
  // .sort()`.
  @override
  Future<VehicleMetaResponse> getMeta() async =>
      VehicleMetaResponse(engineVolumes: [2000, 1600, 2000, 2500]);
  @override
  Future<List<CityResponse>> getCities({String? search}) async => const [];

  @override
  Future<VehicleModelProfileResponse> getProfile(
    ListingVehicleProfileQuery query,
  ) async => VehicleModelProfileResponse();
}

final class _RemoteWithModificationSpecs
    implements ListingCatalogRemoteDataSource {
  @override
  Future<List<VehicleMakeResponse>> getMakes({String? search}) async =>
      const [];

  @override
  Future<VehicleMakesGroupedResponse> getMakesGrouped() async =>
      VehicleMakesGroupedResponse(popular: const [], other: const []);

  @override
  Future<List<VehiclePickerModelResponse>> getModels(String makeId) async =>
      const [];

  @override
  Future<VehicleMetaResponse> getMeta() async => VehicleMetaResponse();
  @override
  Future<List<CityResponse>> getCities({String? search}) async => const [];

  @override
  Future<VehicleModelProfileResponse> getProfile(
    ListingVehicleProfileQuery query,
  ) async => VehicleModelProfileResponse(
    modifications: [
      VehicleModificationResponse(
        id: '40i',
        label: 'xDrive40i',
        engineCapacityLiters: 3.0,
        powerHp: 340,
        doors: 4,
        seats: 5,
        seatsOptions: const [5, 7],
      ),
    ],
    seats: const [5, 7],
  );
}

final class _RemoteWithIncompleteModification
    implements ListingCatalogRemoteDataSource {
  @override
  Future<List<VehicleMakeResponse>> getMakes({String? search}) async =>
      const [];

  @override
  Future<VehicleMakesGroupedResponse> getMakesGrouped() async =>
      VehicleMakesGroupedResponse(popular: const [], other: const []);

  @override
  Future<List<VehiclePickerModelResponse>> getModels(String makeId) async =>
      const [];

  @override
  Future<VehicleMetaResponse> getMeta() async => VehicleMetaResponse();
  @override
  Future<List<CityResponse>> getCities({String? search}) async => const [];

  @override
  Future<VehicleModelProfileResponse> getProfile(
    ListingVehicleProfileQuery query,
  ) async => VehicleModelProfileResponse(
    modifications: [
      // No id and no label/optionName — nothing to key or show a picker
      // chip by, so it must be dropped rather than surfaced as a blank
      // option.
      VehicleModificationResponse(engineCapacityLiters: 2.0, powerHp: 150),
    ],
  );
}

final class _RemoteWithGenerationYears extends _Remote {
  @override
  Future<VehicleModelProfileResponse> getProfile(
    ListingVehicleProfileQuery query,
  ) async => VehicleModelProfileResponse(
    generations: [
      VehicleGenerationResponse(
        id: '241',
        name: 'I Restaylinq 2',
        yearsLabel: '2024 – 2026',
      ),
      VehicleGenerationResponse(
        id: '44',
        name: 'I Restaylinq',
        yearsLabel: '2022 – 2026',
      ),
    ],
  );
}
