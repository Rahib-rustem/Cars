import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft_store.dart';

final class ListingFormController extends ChangeNotifier {
  ListingFormController({
    required int ownerId,
    required ListingCatalogRepository catalog,
    required ListingDraftStore drafts,
  }) : this._(ownerId, catalog, drafts);

  ListingFormController._(this._ownerId, this._catalog, this._drafts);

  static const minimumYear = 1900;
  static const maximumYear = 2030;

  final int _ownerId;
  final ListingCatalogRepository _catalog;
  final ListingDraftStore _drafts;

  ListingDraft draft = const ListingDraft();
  List<ListingCatalogOption> makes = const [];
  List<ListingCatalogOption> models = const [];
  AppFailure? failure;
  bool loadingMakes = false;
  bool loadingModels = false;
  int _modelRequest = 0;

  bool get canContinueVehicleStep =>
      draft.makeId != null &&
      draft.modelId != null &&
      draft.year != null &&
      draft.year! >= minimumYear &&
      draft.year! <= maximumYear;

  Future<void> initialize() async {
    draft = await _drafts.read(_ownerId) ?? const ListingDraft();
    loadingMakes = true;
    notifyListeners();

    final result = await _catalog.getMakes();
    switch (result) {
      case Success(value: final loaded):
        makes = loaded;
        failure = null;
        if (!_contains(loaded, draft.makeId)) {
          draft = draft.copyWith(clearMake: true);
          await _drafts.write(_ownerId, draft);
        }
      case Failure(failure: final nextFailure):
        failure = nextFailure;
    }
    loadingMakes = false;
    notifyListeners();

    if (draft.makeId != null) await _loadModels(draft.makeId!);
  }

  Future<void> selectMake(ListingCatalogOption? make) async {
    _modelRequest++;
    models = const [];
    failure = null;
    draft = draft.selectMake(make);
    await _drafts.write(_ownerId, draft);
    notifyListeners();
    if (make != null) await _loadModels(make.id);
  }

  Future<void> selectModel(ListingCatalogOption? model) async {
    if (model != null && !_contains(models, model.id)) return;
    draft = draft.selectModel(model);
    await _drafts.write(_ownerId, draft);
    notifyListeners();
  }

  Future<void> selectYear(int? year) async {
    if (year != null && (year < minimumYear || year > maximumYear)) return;
    draft = draft.copyWith(year: year, clearYear: year == null);
    await _drafts.write(_ownerId, draft);
    notifyListeners();
  }

  Future<void> _loadModels(String makeId) async {
    final request = ++_modelRequest;
    loadingModels = true;
    notifyListeners();
    final result = await _catalog.getModels(makeId);
    if (request != _modelRequest || draft.makeId != makeId) return;

    switch (result) {
      case Success(value: final loaded):
        models = loaded;
        failure = null;
        if (!_contains(loaded, draft.modelId)) {
          draft = draft.copyWith(clearModel: true);
          await _drafts.write(_ownerId, draft);
        }
      case Failure(failure: final nextFailure):
        failure = nextFailure;
    }
    loadingModels = false;
    notifyListeners();
  }

  static bool _contains(List<ListingCatalogOption> values, String? id) =>
      id != null && values.any((value) => value.id == id);
}
