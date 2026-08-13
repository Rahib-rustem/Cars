import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_catalog_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_catalog_repository_impl.dart';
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
}

final class _Remote implements ListingCatalogRemoteDataSource {
  @override
  Future<List<VehicleMakeResponse>> getMakes() async => const [];

  @override
  Future<List<VehiclePickerModelResponse>> getModels(String makeId) async =>
      const [];

  @override
  Future<VehicleMetaResponse> getMeta() async => VehicleMetaResponse();

  @override
  Future<VehicleModelProfileResponse> getProfile(
    ListingVehicleProfileQuery query,
  ) async {
    return VehicleModelProfileResponse(
      years: [2024, 2025],
      generations: [VehicleGenerationResponse(id: 'g05', name: 'G05')],
      categories: [VehicleOptionResponse(id: null, name: 'SUV')],
      modifications: [
        VehicleModificationResponse(id: '40i', label: 'xDrive40i'),
      ],
    );
  }
}
