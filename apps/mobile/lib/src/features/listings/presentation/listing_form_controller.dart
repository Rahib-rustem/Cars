import 'dart:async';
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
import 'package:avtoline_mobile/src/features/listings/domain/listing_customs_preview.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_price_assessment.dart';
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
    Duration autoSelectDelay = const Duration(milliseconds: 900),
    Duration priceAssessmentDelay = const Duration(milliseconds: 450),
  }) : this._(
         ownerId,
         catalog,
         drafts,
         listings,
         policyRepository,
         listingId,
         autoSelectDelay,
         priceAssessmentDelay,
       );

  ListingFormController._(
    this._ownerId,
    this._catalog,
    this._drafts,
    this._listings,
    this._policyRepository,
    this._listingId,
    this.autoSelectDelay,
    this.priceAssessmentDelay,
  );

  static const minimumYear = 1900;
  static const maximumYear = 2030;

  final int _ownerId;
  final ListingCatalogRepository _catalog;
  final ListingDraftStore _drafts;
  final ListingRepository? _listings;
  final ListingPolicyRepository? _policyRepository;
  final int? _listingId;

  /// Delay before a field with exactly one available option is filled in
  /// automatically, mirroring the web app's single-option auto-select. The
  /// pause is deliberate UX (matches web's own auto-select delay) so the
  /// user sees the option appear before it's picked for them, rather than
  /// having it vanish instantly. Tests pass [Duration.zero] to stay fast.
  final Duration autoSelectDelay;
  bool _disposed = false;

  ListingDraft draft = const ListingDraft();

  /// Backend-marked "popular" makes — always shown. The rest of the
  /// catalog ([otherMakes]) stays hidden behind [revealAllMakes] until
  /// asked for, matching web's MakePicker.
  List<ListingCatalogOption> popularMakes = const [];
  List<ListingCatalogOption> otherMakes = const [];
  bool allMakesRevealed = false;

  /// Search results while [makeSearchActive] — the make grid shows this
  /// instead of [popularMakes]/[otherMakes] the moment the user types
  /// anything, same as web ignoring the popular/other split while
  /// searching.
  List<ListingCatalogOption> makes = const [];
  bool makeSearchActive = false;

  /// Every model for the selected make (unfiltered, unlimited — the
  /// backend never caps this endpoint). [visibleModels] is what's
  /// actually shown by default.
  List<ListingCatalogOption> models = const [];
  bool allModelsRevealed = false;
  bool modelSearchActive = false;

  List<ListingCatalogOption> colors = const [];
  List<ListingCatalogOption> markets = const [];
  List<ListingCatalogOption> extras = const [];

  /// Global engine-volume list (cc) — same role as web's `meta.engineVolumes`:
  /// offered to [ListingVehicleSection] as a dropdown for models with no
  /// cascade/variant data, instead of a free-text field.
  List<int> engineVolumes = const [];
  ListingVehicleProfile profile = const ListingVehicleProfile();
  ListingPolicy policy = ListingPolicy.personal;
  AppFailure? failure;
  bool loadingMakes = false;
  bool loadingModels = false;
  bool loadingProfile = false;

  /// True from the moment the user explicitly clears a pick (taps a
  /// field's "X") until they make a fresh selection anywhere — freezes
  /// the auto-select cascade (see [_scheduleAutoSelect]) and the
  /// reveal-scroll it drives on screen (see `ListingFormScreen`'s
  /// `details-$signature` reveal). Without this, clearing e.g. fuel type
  /// reset every field after it, and — since several of those often have
  /// only one real option for this vehicle — the auto-select cascade
  /// immediately refilled them again behind the user's back, and the
  /// screen scrolled further down as if answering a new step, when the
  /// user had just asked to change something they'd already picked.
  bool cascadePaused = false;

  /// Called by every select*(value) method that can represent either a
  /// real pick or an explicit clear (value == null): pauses on a clear,
  /// resumes on any real pick — including a pick for a *different* field
  /// than the one that was cleared, which is exactly "the user made a new
  /// choice, normal flow can continue."
  void _notePick(Object? value) {
    cascadePaused = value == null;
  }

  /// Web's usePriceAssessment debounce (PRICE_ASSESSMENT_DEBOUNCE_MS).
  final Duration priceAssessmentDelay;

  /// The server's latest answer for the current price inputs, or null while
  /// unknown / not askable — drives the same outlier warning as web.
  ListingPriceAssessment? priceAssessment;
  ListingPriceAssessmentQuery? _priceQuery;
  Timer? _priceAssessmentTimer;

  /// Every change to the form goes through here, so the price check follows
  /// exactly web's inputs (make, model, year, price, currency, mileage,
  /// city, hit/painted/for parts) without each update method knowing about it.
  @override
  void notifyListeners() {
    _schedulePriceAssessment();
    _scheduleCustomsPreview();
    super.notifyListeners();
  }

  /// By-order: the system's customs estimate for the current inputs (web's
  /// useCustomsDutyPreview) — same debounce as the price check.
  ListingCustomsPreview? customsPreview;
  ListingCustomsPreviewStatus customsPreviewStatus =
      ListingCustomsPreviewStatus.needsSpecs;
  ListingCustomsQuery? _customsQuery;
  Timer? _customsPreviewTimer;

  void _scheduleCustomsPreview() {
    if (_disposed) return;
    final query = ListingCustomsQuery.fromDraft(draft);
    if (query == _customsQuery) return;
    _customsQuery = query;
    _customsPreviewTimer?.cancel();
    customsPreview = null;
    final listings = _listings;
    if (query == null || listings == null) {
      customsPreviewStatus = ListingCustomsPreviewStatus.needsSpecs;
      return;
    }
    customsPreviewStatus = ListingCustomsPreviewStatus.loading;
    _customsPreviewTimer = Timer(priceAssessmentDelay, () async {
      final result = await listings.customsPreview(query);
      if (_disposed || query != _customsQuery) return; // a newer input won
      switch (result) {
        case Success(value: final value):
          customsPreview = value;
          customsPreviewStatus = ListingCustomsPreviewStatus.ready;
        case Failure(failure: final failure):
          // Kept, not swallowed: the form says "not answering" and the
          // cause stays in the log.
          debugPrint('[customs preview] request failed: $failure');
          customsPreviewStatus = ListingCustomsPreviewStatus.unavailable;
      }
      super.notifyListeners();
    });
  }

  Future<void> setCustomsOrigin(ListingCustomsOrigin value) async {
    await updateCommercial(draft.commercial.copyWith(customsOrigin: value));
  }

  void _schedulePriceAssessment() {
    if (_disposed) return;
    final query = ListingPriceAssessmentQuery.fromDraft(draft);
    if (query == _priceQuery) return;
    _priceQuery = query;
    _priceAssessmentTimer?.cancel();
    priceAssessment = null;
    final listings = _listings;
    if (query == null || listings == null) return;
    _priceAssessmentTimer = Timer(priceAssessmentDelay, () async {
      final result = await listings.assessPrice(query);
      if (_disposed || query != _priceQuery) return; // a newer input won
      priceAssessment = switch (result) {
        Success(value: final value) => value,
        Failure() => null,
      };
      super.notifyListeners();
    });
  }

  int _modelRequest = 0;
  int _profileRequest = 0;
  Timer? _makeSearchDebounce;
  int _makeSearchRequest = 0;
  Future<void> _draftWrite = Future.value();
  Future<void>? _initialization;

  /// The models grid's default view, mirroring web's ModelPickerPanel:
  /// backend-marked "suggested" models if this make has any, else just
  /// the first 20 — the make/model catalog is large enough that showing
  /// every single model up front would be an overwhelming wall of chips.
  /// [revealAllModels] (or typing a search) shows the rest.
  List<ListingCatalogOption> get visibleModels {
    if (allModelsRevealed) return models;
    final suggested = models.where((model) => model.featured).toList();
    return suggested.isNotEmpty ? suggested : models.take(20).toList();
  }

  bool get hasMoreModels =>
      !allModelsRevealed &&
      !modelSearchActive &&
      models.length > visibleModels.length;

  /// The rest of the catalog beyond [visibleModels] — the "Bütün
  /// modellər" section [revealAllModels] uncovers. Empty once revealed
  /// (everything is already in [visibleModels] at that point) or while
  /// [hasMoreModels] is false (nothing left to reveal).
  List<ListingCatalogOption> get otherModels {
    if (!hasMoreModels) return const [];
    final visible = visibleModels;
    return models
        .where((model) => !visible.any((option) => option.id == model.id))
        .toList();
  }

  void revealAllMakes() {
    allMakesRevealed = true;
    notifyListeners();
  }

  void revealAllModels() {
    allModelsRevealed = true;
    notifyListeners();
  }

  /// Wired to the models grid's search box: while the user is actively
  /// typing, the full unfiltered [models] list is shown (so search covers
  /// the whole catalog, not just the curated [visibleModels] subset) —
  /// same as web treating any non-empty query as "search everything".
  void setModelQuery(String query) {
    final active = query.trim().isNotEmpty;
    if (active == modelSearchActive) return;
    modelSearchActive = active;
    notifyListeners();
  }

  bool get canContinueVehicleStep =>
      draft.makeId != null &&
      draft.modelId != null &&
      draft.year != null &&
      draft.year! >= minimumYear &&
      draft.year! <= maximumYear &&
      draft.vehicle.fuelTypeId != null &&
      draft.vehicle.transmissionId != null &&
      _specsCascadeAnswered &&
      // Required same as web's validateStep1 — either a modification
      // supplied both already (ListingVehicleSection's modificationAnswered
      // implies this), or the free-entry/dropdown boxes are still on
      // screen and need an answer. Deliberately not part of
      // _specsCascadeAnswered: that gate also drives the seat-count
      // auto-select, which has nothing to do with engine size/horsepower
      // and must not wait on them.
      draft.vehicle.engineSize.trim().isNotEmpty &&
      draft.vehicle.horsepower.trim().isNotEmpty;

  bool get canContinueAppearanceStep =>
      canContinueVehicleStep && draft.contact.colorId != null;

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

  Future<void> selectColor(ListingCatalogOption? color) async {
    _notePick(color);
    draft = draft.copyWith(
      contact: draft.contact.copyWith(
        colorId: color?.id,
        colorName: color?.name,
        clearColor: color == null,
      ),
    );
    await _persistDraft();
    notifyListeners();
  }

  /// Cities are searched on demand (debounced by the picker itself), not
  /// preloaded like makes/colors/markets — same as web, which fetches a
  /// fresh page from `/cities?search=...` per keystroke instead of
  /// filtering one giant client-side list.
  Future<Result<List<ListingCatalogOption>>> searchCities(String query) =>
      _catalog.getCities(search: query.trim().isEmpty ? null : query.trim());

  Future<void> selectLocation(ListingCatalogOption? city) async {
    draft = draft.copyWith(
      contact: draft.contact.copyWith(location: city?.name ?? ''),
    );
    await _persistDraft();
    notifyListeners();
  }

  Future<void> selectMarket(ListingCatalogOption? market) async {
    _notePick(market);
    draft = draft.copyWith(
      disclosure: draft.disclosure.copyWith(
        marketId: market?.id,
        marketName: market?.name,
        clearMarket: market == null,
      ),
    );
    await _persistDraft();
    notifyListeners();
  }

  Future<void> toggleExtra(String extraId) async {
    draft = draft.copyWith(disclosure: draft.disclosure.toggleExtra(extraId));
    await _persistDraft();
    notifyListeners();
  }

  Future<void> setHasHit(bool value) async {
    draft = draft.copyWith(
      disclosure: draft.disclosure.copyWith(hasHit: value),
    );
    await _persistDraft();
    notifyListeners();
  }

  Future<void> setPainted(bool value) async {
    draft = draft.copyWith(
      disclosure: draft.disclosure.copyWith(painted: value),
    );
    await _persistDraft();
    notifyListeners();
  }

  Future<void> setForParts(bool value) async {
    draft = draft.copyWith(
      disclosure: draft.disclosure.copyWith(forParts: value),
    );
    await _persistDraft();
    notifyListeners();
  }

  Future<void> setVin(String value) async {
    draft = draft.copyWith(disclosure: draft.disclosure.copyWith(vin: value));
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
    // Local-draft resume only applies to editing an existing listing —
    // resuming a half-finished *edit* session is worth the convenience.
    // A brand-new listing always starts blank, matching the web app: it
    // keeps no memory of a previous abandoned attempt across app restarts.
    final stored = _listingId == null
        ? null
        : await _drafts.read(_ownerId, listingId: _listingId);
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

    final result = await _catalog.getMakesGrouped();
    switch (result) {
      case Success(value: final loaded):
        popularMakes = _filterForPolicy(loaded.popular);
        otherMakes = _filterForPolicy(loaded.other);
        failure = null;
        if (!_contains([...popularMakes, ...otherMakes], draft.makeId)) {
          draft = draft.copyWith(clearMake: true);
          await _persistDraft();
        }
      case Failure(failure: final nextFailure):
        failure = nextFailure;
    }
    loadingMakes = false;
    notifyListeners();
    _scheduleAutoSelect(
      [...popularMakes, ...otherMakes],
      () => draft.makeId,
      selectMake,
    );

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
    _scheduleAutoSelect(colors, () => draft.contact.colorId, selectColor);

    final marketsResult = await _catalog.getMarkets();
    switch (marketsResult) {
      case Success(value: final loaded):
        markets = loaded;
        if (!_contains(loaded, draft.disclosure.marketId)) {
          draft = draft.copyWith(
            disclosure: draft.disclosure.copyWith(clearMarket: true),
          );
          await _persistDraft();
        }
      case Failure():
        break;
    }
    notifyListeners();
    _scheduleAutoSelect(markets, () => draft.disclosure.marketId, selectMarket);

    final extrasResult = await _catalog.getExtras();
    switch (extrasResult) {
      case Success(value: final loaded):
        extras = loaded;
      case Failure():
        break;
    }
    notifyListeners();

    final engineVolumesResult = await _catalog.getEngineVolumes();
    switch (engineVolumesResult) {
      case Success(value: final loaded):
        engineVolumes = loaded;
      case Failure():
        break;
    }
    notifyListeners();

    if (draft.makeId != null) await _loadModels(draft.makeId!);
  }

  /// Typing in the make grid's search box re-queries the full backend
  /// catalog (debounced), bypassing the popular/other split entirely —
  /// same as web treating any non-empty query as "search everything".
  void searchMakes(String query) {
    _makeSearchDebounce?.cancel();
    final trimmed = query.trim();
    makeSearchActive = trimmed.isNotEmpty;
    if (!makeSearchActive) {
      makes = const [];
      notifyListeners();
      return;
    }
    _makeSearchDebounce = Timer(const Duration(milliseconds: 300), () async {
      final request = ++_makeSearchRequest;
      final result = await _catalog.getMakes(search: trimmed);
      if (_disposed || request != _makeSearchRequest) return;
      switch (result) {
        case Success(value: final loaded):
          makes = _filterForPolicy(loaded);
        case Failure():
          break;
      }
      notifyListeners();
    });
  }

  List<ListingCatalogOption> _filterForPolicy(
    List<ListingCatalogOption> values,
  ) => values;

  Future<void> selectMake(ListingCatalogOption? make) async {
    _notePick(make);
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
    _notePick(model);
    _profileRequest++;
    profile = const ListingVehicleProfile();
    draft = draft.selectModel(model);
    await _persistDraft();
    notifyListeners();
    if (model != null) await _loadProfile();
  }

  Future<void> selectYear(int? year) async {
    if (year != null && (year < minimumYear || year > maximumYear)) return;
    _notePick(year);
    draft = draft.copyWith(
      year: year,
      clearYear: year == null,
      // Clearing the year clears its dependent specs too, same as clearing
      // make or model — the profile they were chosen from no longer applies.
      clearVehicle: year == null,
    );
    await _persistDraft();
    notifyListeners();
    if (draft.modelId != null) await _loadProfile();
  }

  Future<void> selectGeneration(ListingCatalogOption? value) {
    _notePick(value);
    return _selectVehicle(draft.vehicle.selectGeneration(value));
  }

  Future<void> selectCategory(ListingCatalogOption? value) {
    _notePick(value);
    return _selectVehicle(draft.vehicle.selectCategory(value));
  }

  Future<void> selectFuelType(ListingCatalogOption? value) {
    _notePick(value);
    return _selectVehicle(draft.vehicle.selectFuelType(value));
  }

  Future<void> selectGear(ListingCatalogOption? value) {
    _notePick(value);
    return _selectVehicle(draft.vehicle.selectGear(value));
  }

  Future<void> selectTransmission(ListingCatalogOption? value) {
    _notePick(value);
    return _selectVehicle(draft.vehicle.selectTransmission(value));
  }

  Future<void> selectModification(ListingCatalogOption? value) async {
    _notePick(value);
    draft = draft.copyWith(vehicle: draft.vehicle.selectModification(value));
    await _persistDraft();
    notifyListeners();
    _scheduleNextVehicleOption();
  }

  /// Manual seat-count pick — no profile re-fetch needed (unlike the
  /// id-cascade fields above), since seat count doesn't narrow any other
  /// field the way fuel type/gear/transmission do.
  Future<void> selectSeats(ListingCatalogOption? value) async {
    _notePick(value);
    draft = draft.copyWith(vehicle: draft.vehicle.selectSeats(value));
    await _persistDraft();
    notifyListeners();
  }

  Future<void> updateEngineSize(String value) async {
    draft = draft.copyWith(vehicle: draft.vehicle.updateEngineSize(value));
    await _persistDraft();
    notifyListeners();
  }

  Future<void> updateHorsepower(String value) async {
    draft = draft.copyWith(vehicle: draft.vehicle.updateHorsepower(value));
    await _persistDraft();
    notifyListeners();
  }

  Future<void> updateBatteryCapacity(String value) async {
    draft = draft.copyWith(vehicle: draft.vehicle.updateBatteryCapacity(value));
    await _persistDraft();
    notifyListeners();
  }

  Future<void> _loadModels(String makeId) async {
    final request = ++_modelRequest;
    loadingModels = true;
    allModelsRevealed = false;
    modelSearchActive = false;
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
    _scheduleAutoSelect(
      models,
      () => draft.modelId,
      selectModel,
      requestGuard: () => _modelRequest,
    );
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
        // Fuel type and transmission are required fields, but some
        // vehicles have no cascade/variant data at all for them — same
        // gap web has, and web's fix is the same one applied here: fall
        // back to a generic list so the field is always answerable
        // instead of leaving the user stuck on a picker with nothing in
        // it (and no way to ever complete this step for that vehicle).
        final resolved =
            loaded.fuelTypes.isNotEmpty && loaded.transmissions.isNotEmpty
            ? loaded
            : ListingVehicleProfile(
                years: loaded.years,
                generations: loaded.generations,
                categories: loaded.categories,
                fuelTypes: loaded.fuelTypes.isNotEmpty
                    ? loaded.fuelTypes
                    : fallbackFuelTypes,
                gears: loaded.gears,
                transmissions: loaded.transmissions.isNotEmpty
                    ? loaded.transmissions
                    : fallbackTransmissions,
                modifications: loaded.modifications,
              );
        profile = resolved;
        failure = null;
        final reconciled = _reconcile(draft.vehicle, resolved);
        if (reconciled != draft.vehicle) {
          draft = draft.copyWith(vehicle: reconciled);
          await _persistDraft();
        }
      case Failure(failure: final nextFailure):
        failure = nextFailure;
    }
    loadingProfile = false;
    notifyListeners();
    _scheduleAutoSelect(
      [
        for (final year in profile.years)
          ListingCatalogOption(id: '$year', name: '$year'),
      ],
      () => draft.year?.toString(),
      (option) => selectYear(int.parse(option.id)),
      requestGuard: () => _profileRequest,
    );
    _scheduleNextVehicleOption();
  }

  // A stage whose own pick doesn't need a fresh profile fetch (modification,
  // seats) used to hand off to the next auto-select immediately — with
  // nothing else in between, that reveal landed right on the heels of the
  // one before it, well under the network round-trip that quietly paced
  // every id-cascade stage (each of those re-fetches a filtered profile
  // before scheduling its own next stage). The gap was real but incidental:
  // once a step's own fetch happened to come back fast (a warm connection,
  // a cheap narrowed query), that stage raced ahead of the ones around it
  // too — reported live as transmission/modification/seats specifically
  // flying by "too fast, not smooth like the earlier ones". Adding this
  // fixed settle here, in the one place every stage funnels through
  // regardless of whether it just fetched anything, makes the pacing a
  // deliberate constant instead of an accident of network timing — for
  // every stage alike, not just the ones that happened to skip a fetch.
  // Scales with [autoSelectDelay] so tests that pass Duration.zero (or a
  // few milliseconds) for it stay just as fast as before.
  Duration get _stageRevealSettle =>
      Duration(milliseconds: (autoSelectDelay.inMilliseconds * 0.35).round());

  void _scheduleNextVehicleOption() {
    unawaited(
      Future<void>.delayed(_stageRevealSettle, () {
        if (_disposed) return;
        _dispatchNextVehicleOption();
      }),
    );
  }

  void _dispatchNextVehicleOption() {
    if (loadingProfile || failure != null || draft.year == null) return;
    final stages = [
      (profile.categories, () => draft.vehicle.categoryId, selectCategory),
      (profile.generations, () => draft.vehicle.generationId, selectGeneration),
      (profile.fuelTypes, () => draft.vehicle.fuelTypeId, selectFuelType),
      (profile.gears, () => draft.vehicle.gearId, selectGear),
      (
        profile.transmissions,
        () => draft.vehicle.transmissionId,
        selectTransmission,
      ),
      (
        profile.modifications,
        () => draft.vehicle.modificationId,
        selectModification,
      ),
    ];
    for (final (values, currentId, select) in stages) {
      if (values.isEmpty || currentId() != null) continue;
      _scheduleAutoSelect(
        values,
        currentId,
        select,
        requestGuard: () => _profileRequest,
      );
      return;
    }
    _scheduleAutoSelect(
      [
        for (final count in seatChoices)
          ListingCatalogOption(id: '$count', name: '$count'),
      ],
      () => draft.vehicle.seats.isEmpty ? null : draft.vehicle.seats,
      selectSeats,
      requestGuard: () => _profileRequest,
      canSelect: () => _specsCascadeAnswered,
    );
  }

  /// Seat counts offered right now — web's `seatChoices`: once a
  /// modification is chosen, exactly the source's counts for it (Palisade
  /// 3.5: 7 or 8); before that, the step's union [ListingVehicleProfile.seats].
  List<int> get seatChoices {
    final modId = draft.vehicle.modificationId;
    if (modId != null) {
      for (final mod in profile.modifications) {
        if (mod.id == modId && mod.seatChoices.isNotEmpty) {
          return mod.seatChoices;
        }
      }
    }
    return profile.seats;
  }

  /// Every id-cascade field the specs group can show (fuel type, gear,
  /// transmission, modification) is either answered or has no catalog
  /// options for this vehicle at all — the same "reached the end of the
  /// cascade" state [ListingVehicleSection]'s own `unlocked` loop
  /// variable ends up in, computed here so the seat-count auto-select can
  /// wait on it too.
  bool get _specsCascadeAnswered {
    final vehicle = draft.vehicle;
    if (draft.year == null || loadingProfile) return false;
    if (profile.categories.isNotEmpty && vehicle.categoryId == null) {
      return false;
    }
    if (profile.generations.isNotEmpty && vehicle.generationId == null) {
      return false;
    }
    if (vehicle.fuelTypeId == null) return false;
    if (profile.gears.isNotEmpty && vehicle.gearId == null) return false;
    if (profile.transmissions.isNotEmpty && vehicle.transmissionId == null) {
      return false;
    }
    if (profile.modifications.isNotEmpty && vehicle.modificationId == null) {
      return false;
    }
    return true;
  }

  static ListingVehicleSelection _reconcile(
    ListingVehicleSelection current,
    ListingVehicleProfile profile,
  ) {
    var next = const ListingVehicleSelection();
    next = next.selectCategory(
      _option(profile.categories, current.categoryId) ??
          _optionByName(profile.categories, current.categoryName),
    );
    next = next.selectGeneration(
      _option(profile.generations, current.generationId),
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
    next = next.selectModification(
      _option(profile.modifications, current.modificationId),
    );
    // Every select* above starts `next` from a blank ListingVehicleSelection
    // and only ever forwards *its own* (still-blank) engineSize/horsepower/
    // doors/seats along the chain — none of them read `current`'s. Left
    // as-is, this silently wiped whatever the user had already typed or
    // picked on every single cascade step (picking gear, transmission,
    // ...), not just on a real make/model switch — contradicting
    // ListingVehicleSelection's own "never reset by an earlier field
    // changing" contract and making the free-entry/manual fields look
    // unset right after being filled in.
    return next
        .updateEngineSize(current.engineSize)
        .updateHorsepower(current.horsepower)
        .updateDoors(current.doors)
        .updateSeats(current.seats);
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
    if (canonical == null || canonical.isEmpty) return null;
    for (final value in values) {
      if (mapListingFuelType(value.name)?.value == canonical) return value;
    }
    return null;
  }

  static ListingCatalogOption? _optionByCanonicalTransmission(
    List<ListingCatalogOption> values,
    String? canonical,
  ) {
    if (canonical == null || canonical.isEmpty) return null;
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

  /// Fills in [values].single automatically after [autoSelectDelay], the
  /// same "only one possible answer" convenience the web app applies —
  /// skipped if the field already has a value. [requestGuard], when given,
  /// must still report the same in-flight-request id when the delay
  /// elapses, so a stale fetch can't clobber a newer selection.
  ///
  /// [currentId] is a getter, not a plain snapshot: a field this call
  /// found unanswered *when scheduled* can easily have been answered by
  /// the time the delay actually elapses — the user picking it directly,
  /// or a *different* auto-select cascade reaching the same field first
  /// (this genuinely happens: selecting a single-option model schedules
  /// this for the model field, but the caller can also select that same
  /// model directly before the timer fires). requestGuard alone doesn't
  /// catch that case — it only detects a *newer* fetch superseding this
  /// one, not "someone already answered this exact field" — so without
  /// re-reading currentId() here too, a stale auto-select still fires and
  /// clobbers whatever the user set in the meantime.
  void _scheduleAutoSelect(
    List<ListingCatalogOption> values,
    String? Function() currentId,
    Future<void> Function(ListingCatalogOption) select, {
    int Function()? requestGuard,
    bool Function()? canSelect,
  }) {
    if (values.length != 1 || currentId() != null) return;
    final option = values.single;
    final expected = requestGuard?.call();
    unawaited(
      Future.delayed(autoSelectDelay, () {
        if (_disposed || cascadePaused) return;
        if (canSelect != null && !canSelect()) return;
        if (requestGuard != null && requestGuard() != expected) return;
        if (currentId() != null) return;
        select(option);
      }),
    );
  }

  @override
  void dispose() {
    _disposed = true;
    _makeSearchDebounce?.cancel();
    _priceAssessmentTimer?.cancel();
    _customsPreviewTimer?.cancel();
    super.dispose();
  }
}
