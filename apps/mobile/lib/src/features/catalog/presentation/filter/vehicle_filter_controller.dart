import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';

final class VehicleFilterController extends ChangeNotifier {
  VehicleFilterController(this._repository);

  final CatalogRepository _repository;
  List<VehicleOption> makes = const [];
  List<VehicleOption> models = const [];
  VehicleOption? selectedMake;
  VehicleOption? selectedModel;
  AppFailure? failure;
  bool loadingMakes = false;
  bool loadingModels = false;

  Future<void> initialize({String? make, String? model}) async {
    loadingMakes = true;
    notifyListeners();
    final result = await _repository.getMakes();
    switch (result) {
      case Success(value: final loaded):
        makes = loaded;
        selectedMake = _byName(loaded, make);
        failure = null;
      case Failure(failure: final nextFailure):
        failure = nextFailure;
    }
    loadingMakes = false;
    notifyListeners();
    if (selectedMake != null) {
      await selectMake(selectedMake, initialModel: model);
    }
  }

  Future<void> selectMake(VehicleOption? make, {String? initialModel}) async {
    selectedMake = make;
    selectedModel = null;
    models = const [];
    failure = null;
    if (make == null) {
      notifyListeners();
      return;
    }
    loadingModels = true;
    notifyListeners();
    final result = await _repository.getModels(make.id);
    switch (result) {
      case Success(value: final loaded):
        models = loaded;
        selectedModel = _byName(loaded, initialModel);
      case Failure(failure: final nextFailure):
        failure = nextFailure;
    }
    loadingModels = false;
    notifyListeners();
  }

  void selectModel(VehicleOption? model) {
    selectedModel = model;
    notifyListeners();
  }

  VehicleOption? _byName(List<VehicleOption> options, String? name) {
    if (name == null) return null;
    for (final option in options) {
      if (option.name.toLowerCase() == name.toLowerCase()) return option;
    }
    return null;
  }
}
