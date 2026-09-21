import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';

final class VehicleFilterController extends ChangeNotifier {
  VehicleFilterController(this._repository);

  final CatalogRepository _repository;
  List<VehicleOption> models = const [];
  VehicleOption? selectedMake;
  VehicleOption? selectedModel;
  String makeDisplay = '';
  String modelDisplay = '';
  String? selectedMakeLogoUrl;
  AppFailure? failure;
  bool loading = false;
  bool loadingModels = false;
  bool allModelsRevealed = false;

  /// The models grid's default view, mirroring web's ModelPickerPanel and
  /// the create-listing form's own `visibleModels`: backend-marked
  /// "suggested" models (the most common ones in the Azerbaijan market)
  /// if this make has any, else just the first 20 — showing every single
  /// model up front is an overwhelming wall of chips for a make like
  /// Mercedes or BMW. [revealAllModels] (or typing a search) shows the
  /// rest.
  List<VehicleOption> get visibleModels {
    if (allModelsRevealed) return models;
    final suggested = models.where((model) => model.featured).toList();
    return suggested.isNotEmpty ? suggested : models.take(20).toList();
  }

  /// The remainder, shown behind the "Bütün modellər" reveal link — same
  /// split as make's popular/other sections.
  List<VehicleOption> get otherModels {
    if (allModelsRevealed) return const [];
    final visibleIds = visibleModels.map((m) => m.id).toSet();
    return models.where((m) => !visibleIds.contains(m.id)).toList();
  }

  void revealAllModels() {
    allModelsRevealed = true;
    notifyListeners();
  }

  Future<void> initialize({String? make, String? model}) async {
    loading = true;
    notifyListeners();
    makeDisplay = make?.trim() ?? '';
    modelDisplay = model?.trim() ?? '';
    selectedMake = null;
    selectedModel = null;
    selectedMakeLogoUrl = null;
    models = const [];
    allModelsRevealed = false;
    failure = null;

    if (makeDisplay.isNotEmpty) {
      final result = await _repository.searchMakes(makeDisplay);
      switch (result) {
        case Success(value: final options):
          selectedMake = _byName(options, makeDisplay);
          selectedMakeLogoUrl = selectedMake?.logoUrl;
        case Failure(failure: final nextFailure):
          failure = nextFailure;
      }
    }

    if (selectedMake != null) {
      await _loadModels(
        selectedMake!,
        initialModel: modelDisplay.isEmpty ? null : modelDisplay,
      );
    }

    loading = false;
    notifyListeners();
  }

  void setMakeText(String text) {
    makeDisplay = text;
    if (selectedMake?.name.toLowerCase() != text.trim().toLowerCase()) {
      selectedMake = null;
      selectedModel = null;
      selectedMakeLogoUrl = null;
      modelDisplay = '';
      models = const [];
      allModelsRevealed = false;
    }
    notifyListeners();
  }

  void setModelText(String text) {
    modelDisplay = text;
    if (selectedModel?.name.toLowerCase() != text.trim().toLowerCase()) {
      selectedModel = null;
    }
    notifyListeners();
  }

  Future<void> pickMake(VehicleOption make) async {
    makeDisplay = make.name;
    selectedMakeLogoUrl = make.logoUrl;
    await selectMake(make);
  }

  void pickModel(VehicleOption model) {
    modelDisplay = model.name;
    selectModel(model);
  }

  Future<void> selectMake(VehicleOption? make, {String? initialModel}) async {
    selectedMake = make;
    selectedModel = null;
    modelDisplay = '';
    models = const [];
    allModelsRevealed = false;
    failure = null;
    if (make == null) {
      // Otherwise appliedMake (makeDisplay.trim()) keeps returning the
      // cleared make — the pill resets visually but the applied filter
      // silently keeps searching by the old make.
      makeDisplay = '';
      selectedMakeLogoUrl = null;
      notifyListeners();
      return;
    }
    makeDisplay = make.name;
    selectedMakeLogoUrl = make.logoUrl;
    await _loadModels(make, initialModel: initialModel);
  }

  Future<void> _loadModels(VehicleOption make, {String? initialModel}) async {
    loadingModels = true;
    notifyListeners();
    final result = await _repository.getModels(make.id);
    switch (result) {
      case Success(value: final loaded):
        models = loaded;
        selectedModel = _byName(loaded, initialModel);
        modelDisplay = selectedModel?.name ?? initialModel ?? '';
      case Failure(failure: final nextFailure):
        failure = nextFailure;
    }
    loadingModels = false;
    notifyListeners();
  }

  void selectModel(VehicleOption? model) {
    selectedModel = model;
    modelDisplay = model?.name ?? '';
    notifyListeners();
  }

  void reset() {
    selectedMake = null;
    selectedModel = null;
    makeDisplay = '';
    modelDisplay = '';
    selectedMakeLogoUrl = null;
    models = const [];
    allModelsRevealed = false;
    failure = null;
    loading = false;
    loadingModels = false;
    notifyListeners();
  }

  String? get appliedMake {
    final trimmed = makeDisplay.trim();
    return trimmed.isEmpty ? null : trimmed;
  }

  String? get appliedModel {
    if (selectedMake == null) return null;
    final trimmed = modelDisplay.trim();
    return trimmed.isEmpty ? null : trimmed;
  }

  VehicleOption? _byName(List<VehicleOption> options, String? name) {
    if (name == null) return null;
    for (final option in options) {
      if (option.name.toLowerCase() == name.toLowerCase()) return option;
    }
    return null;
  }
}
