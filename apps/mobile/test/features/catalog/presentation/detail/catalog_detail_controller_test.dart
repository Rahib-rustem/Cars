import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/catalog_detail_controller.dart';

/// Web/mobile parity (2026-10-24): opening a listing in the app is counted
/// like the web page's ViewCountBeacon — once per opened screen, regardless
/// of whether the detail load itself succeeds; a retry is not a new visit.
void main() {
  test('opening the detail screen records exactly one view', () async {
    final repository = _RecordingRepository();
    final controller = CatalogDetailController(repository, 42);

    await controller.load();

    expect(repository.viewed, [42]);
    expect(controller.detail?.id, 42);
  });

  test('a retry after a failed load does not count a second view', () async {
    final repository = _RecordingRepository(failFirst: true);
    final controller = CatalogDetailController(repository, 7);

    await controller.load();
    expect(controller.failure, isNotNull);
    await controller.load();

    expect(repository.viewed, [7]);
    expect(controller.detail?.id, 7);
  });

  test('a failing view call never breaks the detail screen', () async {
    final repository = _RecordingRepository(viewFails: true);
    final controller = CatalogDetailController(repository, 9);

    await controller.load();

    expect(controller.failure, isNull);
    expect(controller.detail?.id, 9);
  });
}

final class _RecordingRepository implements CatalogRepository {
  _RecordingRepository({this.failFirst = false, this.viewFails = false});

  final bool failFirst;
  final bool viewFails;
  final viewed = <int>[];
  int _loads = 0;

  @override
  Future<Result<void>> recordView(int id) async {
    viewed.add(id);
    return viewFails ? const Failure(NetworkFailure()) : const Success(null);
  }

  @override
  Future<Result<CatalogDetail>> getListing(int id) async {
    _loads++;
    if (failFirst && _loads == 1) return const Failure(NetworkFailure());
    return Success(
      CatalogDetail(
        id: id,
        make: 'Hyundai',
        model: 'Palisade',
        media: const [],
      ),
    );
  }

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}
