import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft_store.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_profile.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_selection.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_form_controller.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing_page.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_policy.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_policy_repository.dart';

void main() {
  const bmw = ListingCatalogOption(id: 'bmw', name: 'BMW');
  const audi = ListingCatalogOption(id: 'audi', name: 'Audi');
  const x5 = ListingCatalogOption(id: 'x5', name: 'X5');
  const a6 = ListingCatalogOption(id: 'a6', name: 'A6');

  test('restores a valid draft through the server catalog', () async {
    final drafts = _MemoryDraftStore(
      const ListingDraft(
        makeId: 'bmw',
        makeName: 'BMW',
        modelId: 'x5',
        modelName: 'X5',
        year: 2024,
        vehicle: ListingVehicleSelection(
          fuelTypeId: 'petrol',
          fuelTypeName: 'Benzin',
          transmissionId: 'automatic',
          transmissionName: 'Avtomat (AT)',
        ),
      ),
    );
    final controller = ListingFormController(
      ownerId: 42,
      catalog: _Catalog(
        makes: const [bmw],
        models: const {
          'bmw': [x5],
        },
      ),
      drafts: drafts,
    );

    await controller.initialize();

    expect(controller.draft.modelName, 'X5');
    expect(controller.draft.submissionKey, hasLength(32));
    expect(controller.canContinueVehicleStep, isTrue);
  });

  test('hydrates edit draft and reconciles canonical vehicle values', () async {
    final drafts = _MemoryDraftStore();
    final controller = ListingFormController(
      ownerId: 42,
      listingId: 7,
      listings: const _Listings(),
      catalog: _Catalog(
        makes: const [bmw],
        models: const {
          'bmw': [x5],
        },
      ),
      drafts: drafts,
    );

    await controller.initialize();

    expect(controller.draft.listingId, 7);
    expect(controller.draft.vehicle.fuelTypeId, 'petrol');
    expect(controller.draft.vehicle.transmissionId, 'automatic');
    expect(controller.canContinueVehicleStep, isTrue);
  });

  test(
    'make change clears stale model and persists the dependency reset',
    () async {
      final drafts = _MemoryDraftStore();
      final controller = ListingFormController(
        ownerId: 42,
        catalog: _Catalog(
          makes: const [bmw, audi],
          models: const {
            'bmw': [x5],
            'audi': [a6],
          },
        ),
        drafts: drafts,
      );
      await controller.initialize();
      await controller.selectMake(bmw);
      await controller.selectModel(x5);

      await controller.selectMake(audi);

      expect(controller.draft.makeId, 'audi');
      expect(controller.draft.modelId, isNull);
      expect(drafts.value?.modelId, isNull);
      expect(controller.models, const [a6]);
    },
  );

  test('late model response cannot overwrite the latest make', () async {
    final catalog = _DeferredCatalog();
    final controller = ListingFormController(
      ownerId: 42,
      catalog: catalog,
      drafts: _MemoryDraftStore(),
    );
    await controller.initialize();

    final first = controller.selectMake(bmw);
    final second = controller.selectMake(audi);
    catalog.audi.complete(const Success([a6]));
    await second;
    catalog.bmw.complete(const Success([x5]));
    await first;

    expect(controller.draft.makeId, 'audi');
    expect(controller.models, const [a6]);
  });

  test(
    'profile cascade resets dependent selections on generation change',
    () async {
      final drafts = _MemoryDraftStore();
      final controller = ListingFormController(
        ownerId: 42,
        catalog: const _CascadeCatalog(),
        drafts: drafts,
      );
      await controller.initialize();
      await controller.selectMake(bmw);
      await controller.selectModel(x5);
      const generation = ListingCatalogOption(id: 'g05', name: 'G05');
      const category = ListingCatalogOption(id: 'suv', name: 'SUV');
      await controller.selectGeneration(generation);
      await controller.selectCategory(category);

      await controller.selectGeneration(null);

      expect(controller.draft.vehicle.generationId, isNull);
      expect(controller.draft.vehicle.categoryId, isNull);
      expect(drafts.value?.vehicle.categoryId, isNull);
    },
  );

  test('importer sees only approved makes and order mode is forced', () async {
    final controller = ListingFormController(
      ownerId: 42,
      catalog: _Catalog(
        makes: const [bmw, audi],
        models: const {
          'bmw': [x5],
          'audi': [a6],
        },
      ),
      drafts: _MemoryDraftStore(),
      policyRepository: const _PolicyRepository(
        ListingPolicy(
          sellerType: ListingSellerType.importer,
          listingCreationAllowed: true,
          orderListingsEnabled: true,
          orderListingRequired: true,
          regularMinimumImages: 3,
          orderMinimumImages: 7,
          eligibleOrderMakes: ['BMW'],
        ),
      ),
    );

    await controller.initialize();

    expect(controller.makes, const [bmw]);
    expect(controller.draft.commercial.availableByOrder, isTrue);
    expect(controller.minimumImages, 7);
  });

  test('showroom order selection follows selected approved make', () async {
    final controller = ListingFormController(
      ownerId: 42,
      catalog: _Catalog(
        makes: const [bmw, audi],
        models: const {
          'bmw': [x5],
          'audi': [a6],
        },
      ),
      drafts: _MemoryDraftStore(),
      policyRepository: const _PolicyRepository(
        ListingPolicy(
          sellerType: ListingSellerType.showroom,
          listingCreationAllowed: true,
          orderListingsEnabled: true,
          orderListingRequired: false,
          regularMinimumImages: 3,
          orderMinimumImages: 7,
          eligibleOrderMakes: ['BMW'],
        ),
      ),
    );
    await controller.initialize();
    await controller.selectMake(bmw);
    await controller.setAvailableByOrder(true);

    expect(controller.canSelectOrderListing, isTrue);
    expect(controller.draft.commercial.availableByOrder, isTrue);

    await controller.selectMake(audi);

    expect(controller.canSelectOrderListing, isFalse);
    expect(controller.draft.commercial.availableByOrder, isFalse);
    expect(controller.minimumImages, 3);
  });
}

final class _PolicyRepository implements ListingPolicyRepository {
  const _PolicyRepository(this.value);

  final ListingPolicy value;

  @override
  Future<Result<ListingPolicy>> getPolicy() async => Success(value);
}

final class _MemoryDraftStore implements ListingDraftStore {
  _MemoryDraftStore([this.value]);

  ListingDraft? value;

  @override
  Future<void> clear(int ownerId, {int? listingId}) async => value = null;

  @override
  Future<void> clearAllForOwner(int ownerId) async => value = null;

  @override
  Future<ListingDraft?> read(int ownerId, {int? listingId}) async => value;

  @override
  Future<void> write(int ownerId, ListingDraft draft, {int? listingId}) async =>
      value = draft;
}

final class _Listings implements ListingRepository {
  const _Listings();

  @override
  Future<Result<ListingDraft>> editDraft(int listingId) async => const Success(
    ListingDraft(
      listingId: 7,
      makeId: 'bmw',
      makeName: 'BMW',
      modelId: 'x5',
      modelName: 'X5',
      year: 2024,
      vehicle: ListingVehicleSelection(
        fuelTypeName: 'GASOLINE',
        transmissionName: 'AUTOMATIC',
      ),
    ),
  );

  @override
  Future<Result<ManagedListingPage>> mine({int page = 0, int size = 20}) =>
      throw UnimplementedError();

  @override
  Future<Result<CarResponse>> save({
    required CreateCarRequest request,
    required String submissionKey,
    int? listingId,
  }) => throw UnimplementedError();
}

final class _Catalog implements ListingCatalogRepository {
  const _Catalog({required this.makes, required this.models});

  final List<ListingCatalogOption> makes;
  final Map<String, List<ListingCatalogOption>> models;

  @override
  Future<Result<List<ListingCatalogOption>>> getColors() async =>
      const Success([]);

  @override
  Future<Result<List<ListingCatalogOption>>> getMakes() async => Success(makes);

  @override
  Future<Result<List<ListingCatalogOption>>> getModels(String makeId) async =>
      Success(models[makeId] ?? const []);

  @override
  Future<Result<ListingVehicleProfile>> getProfile(
    ListingVehicleProfileQuery query,
  ) async => const Success(
    ListingVehicleProfile(
      fuelTypes: [ListingCatalogOption(id: 'petrol', name: 'Benzin')],
      transmissions: [
        ListingCatalogOption(id: 'automatic', name: 'Avtomat (AT)'),
      ],
    ),
  );
}

final class _DeferredCatalog implements ListingCatalogRepository {
  final bmw = Completer<Result<List<ListingCatalogOption>>>();
  final audi = Completer<Result<List<ListingCatalogOption>>>();

  @override
  Future<Result<List<ListingCatalogOption>>> getColors() async =>
      const Success([]);

  @override
  Future<Result<List<ListingCatalogOption>>> getMakes() async =>
      const Success([bmwOption, audiOption]);

  static const bmwOption = ListingCatalogOption(id: 'bmw', name: 'BMW');
  static const audiOption = ListingCatalogOption(id: 'audi', name: 'Audi');

  @override
  Future<Result<List<ListingCatalogOption>>> getModels(String makeId) =>
      makeId == 'bmw' ? bmw.future : audi.future;

  @override
  Future<Result<ListingVehicleProfile>> getProfile(
    ListingVehicleProfileQuery query,
  ) async => const Success(ListingVehicleProfile());
}

final class _CascadeCatalog implements ListingCatalogRepository {
  const _CascadeCatalog();

  @override
  Future<Result<List<ListingCatalogOption>>> getColors() async =>
      const Success([]);

  @override
  Future<Result<List<ListingCatalogOption>>> getMakes() async =>
      const Success([ListingCatalogOption(id: 'bmw', name: 'BMW')]);

  @override
  Future<Result<List<ListingCatalogOption>>> getModels(String makeId) async =>
      const Success([ListingCatalogOption(id: 'x5', name: 'X5')]);

  @override
  Future<Result<ListingVehicleProfile>> getProfile(
    ListingVehicleProfileQuery query,
  ) async => const Success(
    ListingVehicleProfile(
      generations: [ListingCatalogOption(id: 'g05', name: 'G05')],
      categories: [ListingCatalogOption(id: 'suv', name: 'SUV')],
    ),
  );
}
