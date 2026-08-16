import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_meta.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/filter/vehicle_filter_controller.dart';
import 'package:flutter_test/flutter_test.dart';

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
  });
}

final class _VehicleRepository implements CatalogRepository {
  final toyota = const VehicleOption(id: 'toyota', name: 'Toyota');
  final bmw = const VehicleOption(id: 'bmw', name: 'BMW');
  final corolla = const VehicleOption(id: 'corolla', name: 'Corolla');
  final x5 = const VehicleOption(id: 'x5', name: 'X5');
  final requestedMakeIds = <String>[];

  @override
  Future<Result<List<VehicleOption>>> getMakes() async =>
      Success([toyota, bmw]);

  @override
  Future<Result<List<VehicleOption>>> getModels(String makeId) async {
    requestedMakeIds.add(makeId);
    return Success(makeId == toyota.id ? [corolla] : [x5]);
  }

  @override
  Future<Result<CatalogMeta>> getMeta() async => const Success(CatalogMeta());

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
}
