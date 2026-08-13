import 'dart:convert';
import 'dart:math';

import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_commercial_details.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_contact_details.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft_store.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_profile.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_draft_item.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_selection.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_value_mapper.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_policy.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_policy_repository.dart';

final class ListingFormController extends ChangeNotifier {
  ListingFormController({
    required int ownerId,
    required ListingCatalogRepository catalog,
    required ListingDraftStore drafts,
    ListingRepository? listings,
    ListingPolicyRepository? policyRepository,
    int? listingId,
  }) : this._(ownerId, catalog, drafts, listings, policyRepository, listingId);

  ListingFormController._(
    this._ownerId,
    this._catalog,
    this._drafts,
    this._listings,
    this._policyRepository,
    this._listingId,
  );

  static const minimumYear = 1900;
  static const maximumYear = 2030;

  final int _ownerId;
  final ListingCatalogRepository _catalog;
  final ListingDraftStore _drafts;
  final ListingRepository? _listings;
  final ListingPolicyRepository? _policyRepository;
  final int? _listingId;

  ListingDraft draft = const ListingDraft();
  List<ListingCatalogOption> makes = const [];
  List<ListingCatalogOption> models = const [];
  List<ListingCatalogOption> colors = const [];
  ListingVehicleProfile profile = const ListingVehicleProfile();
  ListingPolicy policy = ListingPolicy.personal;
  AppFailure? failure;
  bool loadingMakes = false;
  bool loadingModels = false;
  bool loadingProfile = false;
  int _modelRequest = 0;
  int _profileRequest = 0;
  Future<void> _draftWrite = Future.value();
  Future<void>? _initialization;

  bool get canContinueVehicleStep =>
      draft.makeId != null &&
      draft.modelId != null &&
      draft.year != null &&
      draft.year! >= minimumYear &&
      draft.year! <= maximumYear &&
      draft.vehicle.fuelTypeId != null &&
      draft.vehicle.transmissionId != null;

  bool get canContinueCommercialStep => draft.commercial.isValid;

  bool get canContinueContactStep => draft.contact.isValid;

  Future<void> updateCommercial(ListingCommercialDetails value) async {
    draft = draft.copyWith(commercial: value);
    await _persistDraft();
    notifyListeners();
  }

  Future<void> updateContact(ListingContactDetails value) async {
    draft = draft.copyWith(contact: value);
    await _persistDraft();
    notifyListeners();
  }

  Future<void> updateMedia(List<ListingMediaDraftItem> value) async {
    draft = draft.copyWith(media: List.unmodifiable(value));
    await _persistDraft();
    notifyListeners();
  }

  Future<void> initialize() => _initialization ??= _initialize();

  Future<void> _initialize() async {
    if (_policyRepository != null) {
      switch (await _policyRepository.getPolicy()) {
        case Success(value: final loaded):
          policy = loaded;
        case Failure(failure: final nextFailure):
          failure = nextFailure;
          notifyListeners();
          return;
      }
    }
    final stored = await _drafts.read(_ownerId, listingId: _listingId);
    if (stored != null) {
      draft = stored;
    } else if (_listingId != null && _listings != null) {
      switch (await _listings.editDraft(_listingId)) {
        case Success(value: final loaded):
          draft = loaded;
          await _persistDraft();
        case Failure(failure: final nextFailure):
          failure = nextFailure;
          notifyListeners();
          return;
      }
    }
    if (draft.submissionKey == null) {
      draft = draft.copyWith(submissionKey: _newSubmissionKey());
      await _persistDraft();
    }
    if (policy.orderListingRequired && !draft.commercial.availableByOrder) {
      draft = draft.copyWith(
        commercial: draft.commercial.copyWith(availableByOrder: true),
      );
      await _persistDraft();
    }
    loadingMakes = true;
    notifyListeners();

    final result = await _catalog.getMakes();
    switch (result) {
      case Success(value: final loaded):
        makes = policy.sellerType == ListingSellerType.importer
            ? loaded.where((item) => policy.isOrderEligible(item.name)).toList()
            : loaded;
        failure = null;
        if (!_contains(makes, draft.makeId)) {
          draft = draft.copyWith(clearMake: true);
          await _persistDraft();
        }
      case Failure(failure: final nextFailure):
        failure = nextFailure;
    }
    loadingMakes = false;
    notifyListeners();

    final colorsResult = await _catalog.getColors();
    switch (colorsResult) {
      case Success(value: final loaded):
        colors = loaded;
        if (draft.contact.colorId == null && draft.contact.colorName != null) {
          final matched = _optionByName(loaded, draft.contact.colorName);
          if (matched != null) {
            draft = draft.copyWith(
              contact: draft.contact.copyWith(
                colorId: matched.id,
                colorName: matched.name,
              ),
            );
            await _persistDraft();
          }
        }
        if (!_contains(loaded, draft.contact.colorId)) {
          draft = draft.copyWith(
            contact: ListingContactDetails(
              contactName: draft.contact.contactName,
              contactPhone: draft.contact.contactPhone,
              contactEmail: draft.contact.contactEmail,
              location: draft.contact.location,
              description: draft.contact.description,
            ),
          );
          await _persistDraft();
        }
      case Failure(failure: final nextFailure):
        failure = nextFailure;
    }
    notifyListeners();

    if (draft.makeId != null) await _loadModels(draft.makeId!);
  }

  Future<void> selectMake(ListingCatalogOption? make) async {
    _modelRequest++;
    _profileRequest++;
    models = const [];
    profile = const ListingVehicleProfile();
    failure = null;
    draft = draft.selectMake(make);
    if (!policy.orderListingRequired &&
        !policy.isOrderEligible(make?.name) &&
        draft.commercial.availableByOrder) {
      draft = draft.copyWith(
        commercial: draft.commercial.copyWith(availableByOrder: false),
      );
    }
    await _persistDraft();
    notifyListeners();
    if (make != null) await _loadModels(make.id);
  }

  bool get canSelectOrderListing =>
      policy.orderListingsEnabled &&
      !policy.orderListingRequired &&
      policy.isOrderEligible(draft.makeName);

  int get minimumImages =>
      policy.minimumImages(availableByOrder: draft.commercial.availableByOrder);

  Future<void> setAvailableByOrder(bool value) async {
    if (policy.orderListingRequired) value = true;
    if (value && !canSelectOrderListing && !policy.orderListingRequired) return;
    await updateCommercial(draft.commercial.copyWith(availableByOrder: value));
  }

  Future<void> selectModel(ListingCatalogOption? model) async {
    if (model != null && !_contains(models, model.id)) return;
    _profileRequest++;
    profile = const ListingVehicleProfile();
    draft = draft.selectModel(model);
    await _persistDraft();
    notifyListeners();
    if (model != null) await _loadProfile();
  }

  Future<void> selectYear(int? year) async {
    if (year != null && (year < minimumYear || year > maximumYear)) return;
    draft = draft.copyWith(year: year, clearYear: year == null);
    await _persistDraft();
    notifyListeners();
    if (draft.modelId != null) await _loadProfile();
  }

  Future<void> selectGeneration(ListingCatalogOption? value) =>
      _selectVehicle(draft.vehicle.selectGeneration(value));

  Future<void> selectCategory(ListingCatalogOption? value) =>
      _selectVehicle(draft.vehicle.selectCategory(value));

  Future<void> selectFuelType(ListingCatalogOption? value) =>
      _selectVehicle(draft.vehicle.selectFuelType(value));

  Future<void> selectGear(ListingCatalogOption? value) =>
      _selectVehicle(draft.vehicle.selectGear(value));

  Future<void> selectTransmission(ListingCatalogOption? value) =>
      _selectVehicle(draft.vehicle.selectTransmission(value));

  Future<void> selectModification(ListingCatalogOption? value) async {
    draft = draft.copyWith(vehicle: draft.vehicle.selectModification(value));
    await _persistDraft();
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
          await _persistDraft();
        }
      case Failure(failure: final nextFailure):
        failure = nextFailure;
    }
    loadingModels = false;
    notifyListeners();
    if (draft.modelId != null) await _loadProfile();
  }

  Future<void> _selectVehicle(ListingVehicleSelection selection) async {
    draft = draft.copyWith(vehicle: selection);
    await _persistDraft();
    notifyListeners();
    await _loadProfile();
  }

  Future<void> _loadProfile() async {
    final makeId = draft.makeId;
    final modelId = draft.modelId;
    if (makeId == null || modelId == null) return;
    final request = ++_profileRequest;
    loadingProfile = true;
    notifyListeners();
    final selection = draft.vehicle;
    final result = await _catalog.getProfile(
      ListingVehicleProfileQuery(
        makeId: makeId,
        modelId: modelId,
        modelName: draft.modelName,
        year: draft.year,
        generationId: selection.generationId,
        categoryId: selection.categoryId,
        fuelTypeId: selection.fuelTypeId,
        gearId: selection.gearId,
        transmissionId: selection.transmissionId,
      ),
    );
    if (request != _profileRequest || draft.modelId != modelId) return;
    switch (result) {
      case Success(value: final loaded):
        profile = loaded;
        failure = null;
        final reconciled = _reconcile(draft.vehicle, loaded);
        if (reconciled != draft.vehicle) {
          draft = draft.copyWith(vehicle: reconciled);
          await _persistDraft();
        }
      case Failure(failure: final nextFailure):
        failure = nextFailure;
    }
    loadingProfile = false;
    notifyListeners();
  }

  static ListingVehicleSelection _reconcile(
    ListingVehicleSelection current,
    ListingVehicleProfile profile,
  ) {
    var next = const ListingVehicleSelection();
    next = next.selectGeneration(
      _option(profile.generations, current.generationId),
    );
    next = next.selectCategory(
      _option(profile.categories, current.categoryId) ??
          _optionByName(profile.categories, current.categoryName),
    );
    next = next.selectFuelType(
      _option(profile.fuelTypes, current.fuelTypeId) ??
          _optionByCanonicalFuel(profile.fuelTypes, current.fuelTypeName),
    );
    next = next.selectGear(_option(profile.gears, current.gearId));
    next = next.selectTransmission(
      _option(profile.transmissions, current.transmissionId) ??
          _optionByCanonicalTransmission(
            profile.transmissions,
            current.transmissionName,
          ),
    );
    return next.selectModification(
      _option(profile.modifications, current.modificationId),
    );
  }

  static ListingCatalogOption? _option(
    List<ListingCatalogOption> values,
    String? id,
  ) {
    for (final value in values) {
      if (value.id == id) return value;
    }
    return null;
  }

  static ListingCatalogOption? _optionByName(
    List<ListingCatalogOption> values,
    String? name,
  ) {
    final normalized = name?.trim().toLowerCase();
    if (normalized == null || normalized.isEmpty) return null;
    for (final value in values) {
      if (value.name.trim().toLowerCase() == normalized) return value;
    }
    return null;
  }

  static ListingCatalogOption? _optionByCanonicalFuel(
    List<ListingCatalogOption> values,
    String? canonical,
  ) {
    for (final value in values) {
      if (mapListingFuelType(value.name)?.value == canonical) return value;
    }
    return null;
  }

  static ListingCatalogOption? _optionByCanonicalTransmission(
    List<ListingCatalogOption> values,
    String? canonical,
  ) {
    for (final value in values) {
      if (mapListingTransmission(value.name)?.value == canonical) return value;
    }
    return null;
  }

  static bool _contains(List<ListingCatalogOption> values, String? id) =>
      id != null && values.any((value) => value.id == id);

  static String _newSubmissionKey() {
    final random = Random.secure();
    final bytes = List<int>.generate(24, (_) => random.nextInt(256));
    return base64UrlEncode(bytes).replaceAll('=', '');
  }

  Future<void> _persistDraft() {
    final snapshot = draft;
    _draftWrite = _draftWrite.then(
      (_) => _drafts.write(_ownerId, snapshot, listingId: _listingId),
    );
    return _draftWrite;
  }
}
