import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_meta.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/filter/vehicle_filter_controller.dart';
import 'package:flutter_test/flutter_test.dart';

import '../test_support/catalog_repository_vehicle_search_stubs.dart';

void main() {
  test('loads models from the selected make and resets stale model', () async {
    final repository = _VehicleRepository();
    final controller = VehicleFilterController(repository);
    await controller.initialize();

    await controller.selectMake(repository.toyota);
    controller.selectModel(repository.corolla);
    await controller.selectMake(repository.bmw);

    expect(repository.requestedMakeIds, ['toyota', 'bmw']);
    expect(controller.selectedMake, repository.bmw);
    expect(controller.selectedModel, isNull);
    expect(controller.models, [repository.x5]);
  });

  test('restores make and model names from an existing filter', () async {
    final repository = _VehicleRepository();
    final controller = VehicleFilterController(repository);

    await controller.initialize(make: 'Toyota', model: 'Corolla');

    expect(controller.selectedMake, repository.toyota);
    expect(controller.selectedModel, repository.corolla);
    expect(controller.makeDisplay, 'Toyota');
    expect(controller.modelDisplay, 'Corolla');
  });

  group('visibleModels', () {
    test(
      'shows only the backend-marked "suggested" models by default',
      () async {
        final repository = _VehicleRepository();
        final controller = VehicleFilterController(repository);

        await controller.selectMake(repository.subaru);

        expect(controller.visibleModels, [repository.forester]);
        expect(controller.otherModels, [
          repository.impreza,
          repository.outback,
        ]);
      },
    );

    test('falls back to the first 20 when nothing is suggested', () async {
      final repository = _VehicleRepository();
      final controller = VehicleFilterController(repository);

      await controller.selectMake(repository.bmw);

      expect(controller.visibleModels, [repository.x5]);
      expect(controller.otherModels, isEmpty);
    });

    test('revealAllModels shows every model and empties otherModels', () async {
      final repository = _VehicleRepository();
      final controller = VehicleFilterController(repository);
      await controller.selectMake(repository.subaru);

      controller.revealAllModels();

      expect(controller.allModelsRevealed, isTrue);
      expect(controller.visibleModels, [
        repository.forester,
        repository.impreza,
        repository.outback,
      ]);
      expect(controller.otherModels, isEmpty);
    });

    test('picking a different make resets the reveal-all state', () async {
      final repository = _VehicleRepository();
      final controller = VehicleFilterController(repository);
      await controller.selectMake(repository.subaru);
      controller.revealAllModels();

      await controller.selectMake(repository.toyota);

      expect(controller.allModelsRevealed, isFalse);
    });
  });
}

final class _VehicleRepository
    with CatalogRepositoryVehicleSearchStubs
    implements CatalogRepository {
  final toyota = const VehicleOption(id: 'toyota', name: 'Toyota');
  final bmw = const VehicleOption(id: 'bmw', name: 'BMW');
  final subaru = const VehicleOption(id: 'subaru', name: 'Subaru');
  final corolla = const VehicleOption(id: 'corolla', name: 'Corolla');
  final x5 = const VehicleOption(id: 'x5', name: 'X5');
  // Only Forester is backend-marked "suggested" — the most common Subaru
  // in the Azerbaijan market, per the same flag create-listing's picker
  // already uses.
  final forester = const VehicleOption(
    id: 'forester',
    name: 'Forester',
    featured: true,
  );
  final impreza = const VehicleOption(id: 'impreza', name: 'Impreza');
  final outback = const VehicleOption(id: 'outback', name: 'Outback');
  final requestedMakeIds = <String>[];

  @override
  Future<Result<List<VehicleOption>>> getMakes() async =>
      Success([toyota, bmw, subaru]);

  @override
  Future<Result<List<VehicleOption>>> searchMakes(String query) async {
    final makes = await getMakes();
    if (query.trim().isEmpty) return makes;
    return switch (makes) {
      Success(value: final items) => Success(
        items
            .where(
              (item) =>
                  item.name.toLowerCase().contains(query.trim().toLowerCase()),
            )
            .toList(),
      ),
      Failure(failure: final failure) => Failure(failure),
    };
  }

  @override
  Future<Result<List<VehicleOption>>> getModels(String makeId) async {
    requestedMakeIds.add(makeId);
    if (makeId == toyota.id) return Success([corolla]);
    if (makeId == subaru.id) return Success([forester, impreza, outback]);
    return Success([x5]);
  }

  @override
  Future<Result<CatalogMeta>> getMeta() async => const Success(CatalogMeta());

  @override
  Future<Result<List<VehicleOption>>> searchCities(String query) async =>
      const Success([]);

  @override
  Future<Result<CatalogDetail>> getListing(int id) =>
      throw UnimplementedError();

  @override
  Future<Result<CatalogPage>> getListings({
    CatalogFilter filter = const CatalogFilter(),
    int page = 0,
    int size = 20,
  }) => throw UnimplementedError();

  @override
  Future<Result<String>> revealContactPhone(int id) =>
      throw UnimplementedError();

  @override
  Future<Result<void>> recordView(int id) async => const Success(null);
}
