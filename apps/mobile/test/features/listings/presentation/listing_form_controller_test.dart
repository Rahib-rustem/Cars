import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/features/listings/domain/listing_price_assessment.dart';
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
import 'package:avtoline_mobile/src/features/listings/domain/listing_customs_preview.dart';

void main() {
  const bmw = ListingCatalogOption(id: 'bmw', name: 'BMW');
  const audi = ListingCatalogOption(id: 'audi', name: 'Audi');
  const x5 = ListingCatalogOption(id: 'x5', name: 'X5');
  const a6 = ListingCatalogOption(id: 'a6', name: 'A6');

  test(
    'seats and modification wait at every unanswered vehicle stage',
    () async {
      const suv = ListingCatalogOption(id: 'suv', name: 'SUV');
      const gen = ListingCatalogOption(id: 'g1', name: 'I');
      const fuel = ListingCatalogOption(id: 'petrol', name: 'Benzin');
      const gear = ListingCatalogOption(id: 'awd', name: 'Tam');
      const trans = ListingCatalogOption(id: 'at', name: 'Avtomat (AT)');
      final c = ListingFormController(
        ownerId: 42,
        drafts: _MemoryDraftStore(),
        autoSelectDelay: Duration.zero,
        catalog: const _Catalog(
          makes: [bmw],
          models: {
            'bmw': [x5],
          },
          profile: ListingVehicleProfile(
            categories: [
              suv,
              ListingCatalogOption(id: 'sedan', name: 'Sedan'),
            ],
            generations: [
              gen,
              ListingCatalogOption(id: 'g2', name: 'II'),
            ],
            fuelTypes: [
              fuel,
              ListingCatalogOption(id: 'diesel', name: 'Dizel'),
            ],
            gears: [
              gear,
              ListingCatalogOption(id: 'fwd', name: 'Ön'),
            ],
            transmissions: [
              trans,
              ListingCatalogOption(id: 'mt', name: 'Mexaniki'),
            ],
            modifications: [
              ListingCatalogOption(
                id: 'mod',
                name: '2.0',
                engineCapacityLiters: 2.0,
                powerHp: 150,
                seats: 5,
              ),
            ],
            seats: [5],
          ),
        ),
      );
      addTearDown(c.dispose);
      await c.initialize();
      await c.selectMake(bmw);
      await c.selectModel(x5);
      await c.selectYear(2023);
      for (final choose in <Future<void> Function()>[
        () => c.selectCategory(suv),
        () => c.selectGeneration(gen),
        () => c.selectFuelType(fuel),
        () => c.selectGear(gear),
        () => c.selectTransmission(trans),
      ]) {
        await Future<void>.delayed(const Duration(milliseconds: 10));
        expect(c.draft.vehicle.seats, isEmpty);
        expect(c.draft.vehicle.modificationId, isNull);
        expect(c.canContinueVehicleStep, isFalse);
        await choose();
      }
      await Future<void>.delayed(const Duration(milliseconds: 10));
      expect(c.draft.vehicle.modificationId, 'mod');
      expect(c.draft.vehicle.seats, '5');
      expect(c.canContinueVehicleStep, isTrue);
    },
  );

  test('pacing between cascade stages stays consistent even when a stage '
      'needs no fresh profile fetch (modification) — a fixed settle delay '
      'replaces the fetch as what paces it, instead of the reveal landing '
      'right on the heels of the one before it and reading as "too fast, '
      'not smooth like the earlier ones"', () async {
    const suv = ListingCatalogOption(id: 'suv', name: 'SUV');
    const gen = ListingCatalogOption(id: 'g1', name: 'I');
    const fuel = ListingCatalogOption(id: 'petrol', name: 'Benzin');
    const gear = ListingCatalogOption(id: 'awd', name: 'Tam');
    const trans = ListingCatalogOption(id: 'at', name: 'Avtomat (AT)');
    const autoSelectDelay = Duration(milliseconds: 100);
    final c = ListingFormController(
      ownerId: 42,
      drafts: _MemoryDraftStore(),
      autoSelectDelay: autoSelectDelay,
      catalog: const _Catalog(
        makes: [bmw],
        models: {
          'bmw': [x5],
        },
        profile: ListingVehicleProfile(
          categories: [suv],
          generations: [gen],
          fuelTypes: [fuel],
          gears: [gear],
          transmissions: [trans],
          modifications: [
            ListingCatalogOption(id: 'mod', name: '2.0', seats: 5),
          ],
          seats: [5],
        ),
      ),
    );
    addTearDown(c.dispose);
    await c.initialize();
    await c.selectMake(bmw);
    await c.selectModel(x5);
    await c.selectYear(2023);

    DateTime? transmissionAt;
    DateTime? modificationAt;
    c.addListener(() {
      if (transmissionAt == null && c.draft.vehicle.transmissionId != null) {
        transmissionAt = DateTime.now();
      }
      if (modificationAt == null && c.draft.vehicle.modificationId != null) {
        modificationAt = DateTime.now();
      }
    });

    // Category, generation, fuel type, gear and transmission each have
    // exactly one option here, so the whole chain auto-selects on its
    // own, ending with modification (also single-option).
    await Future<void>.delayed(const Duration(seconds: 2));

    expect(transmissionAt, isNotNull);
    expect(modificationAt, isNotNull);

    final gap = modificationAt!.difference(transmissionAt!);
    // Modification's own pick needs no profile re-fetch, so without the
    // settle delay this gap would be just ~autoSelectDelay (~100ms) —
    // the exact live-reported bug. The settle adds a fixed ~35ms on top
    // (35% of autoSelectDelay), giving a comfortable, deterministic
    // margin above the old, too-fast behavior.
    expect(gap.inMilliseconds, greaterThanOrEqualTo(120));
    expect(gap.inMilliseconds, lessThan(500));
  });

  test('a brand-new listing never resumes a previously saved local draft '
      '(matches the web app, which keeps no memory of it either)', () async {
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
      autoSelectDelay: Duration.zero,
    );

    await controller.initialize();

    expect(controller.draft.modelName, isNull);
    expect(controller.draft.submissionKey, hasLength(32));
  });

  test('resuming an edit session restores its own local draft before asking '
      'the server', () async {
    final drafts = _MemoryDraftStore(
      const ListingDraft(
        listingId: 7,
        makeId: 'bmw',
        makeName: 'BMW',
        modelId: 'x5',
        modelName: 'X5',
        year: 2024,
      ),
    );
    final controller = ListingFormController(
      ownerId: 42,
      listingId: 7,
      listings: const _UnreachableListings(),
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

  test('profile cascade resets dependent selections on category change '
      '(body type comes before generation, matching web)', () async {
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
    await controller.selectCategory(category);
    await controller.selectGeneration(generation);

    await controller.selectCategory(null);

    expect(controller.draft.vehicle.categoryId, isNull);
    expect(controller.draft.vehicle.generationId, isNull);
    expect(drafts.value?.vehicle.generationId, isNull);
  });

  test(
    'clearing generation does not wipe the already-answered body type '
    '(generation is the dependent field, not the other way around)',
    () async {
      final controller = ListingFormController(
        ownerId: 42,
        catalog: const _CascadeCatalog(),
        drafts: _MemoryDraftStore(),
      );
      await controller.initialize();
      await controller.selectMake(bmw);
      await controller.selectModel(x5);
      const generation = ListingCatalogOption(id: 'g05', name: 'G05');
      const category = ListingCatalogOption(id: 'suv', name: 'SUV');
      await controller.selectCategory(category);
      await controller.selectGeneration(generation);

      await controller.selectGeneration(null);

      expect(controller.draft.vehicle.generationId, isNull);
      expect(controller.draft.vehicle.categoryId, 'suv');
    },
  );

  test('showroom can mark any selected make as by-order', () async {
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
          eligibleOrderMakes: [],
        ),
      ),
    );
    await controller.initialize();
    await controller.selectMake(bmw);
    await controller.setAvailableByOrder(true);

    expect(controller.canSelectOrderListing, isTrue);
    expect(controller.draft.commercial.availableByOrder, isTrue);

    await controller.selectMake(audi);
    await controller.setAvailableByOrder(true);

    expect(controller.canSelectOrderListing, isTrue);
    expect(controller.draft.commercial.availableByOrder, isTrue);
    expect(controller.minimumImages, 7);
  });

  test(
    'a dealer without a salon is not forced into by-order — same as web',
    () async {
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
            eligibleOrderMakes: [],
          ),
        ),
      );

      await controller.initialize();
      await controller.selectMake(bmw);

      expect(controller.draft.commercial.availableByOrder, isFalse);
      expect(controller.canSelectOrderListing, isTrue);
      expect(controller.minimumImages, 3);

      await controller.setAvailableByOrder(true);
      expect(controller.draft.commercial.availableByOrder, isTrue);
      expect(controller.minimumImages, 7);
    },
  );

  test(
    'a field with exactly one option fills itself in after the delay',
    () async {
      final controller = ListingFormController(
        ownerId: 42,
        catalog: const _CascadeCatalog(),
        drafts: _MemoryDraftStore(),
        autoSelectDelay: const Duration(milliseconds: 5),
      );
      await controller.initialize();

      // Single make and single model: both chain-select without any of
      // selectMake/selectModel being called directly by the test.
      await Future<void>.delayed(const Duration(milliseconds: 60));

      expect(controller.draft.makeId, 'bmw');
      expect(controller.draft.modelId, 'x5');
      // The fake profile's single generation auto-selects too, while its
      // two categories are left for the user.
      expect(controller.draft.vehicle.generationId, isNull);
      expect(controller.draft.vehicle.categoryId, isNull);
    },
  );

  test('does not auto-select when a field has more than one option', () async {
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
      autoSelectDelay: const Duration(milliseconds: 5),
    );
    await controller.initialize();
    await Future<void>.delayed(const Duration(milliseconds: 30));

    expect(controller.draft.makeId, isNull);
  });

  test('a single available color auto-selects', () async {
    final controller = ListingFormController(
      ownerId: 42,
      catalog: const _SingleColorCatalog(),
      drafts: _MemoryDraftStore(),
      autoSelectDelay: const Duration(milliseconds: 5),
    );
    await controller.initialize();
    await Future<void>.delayed(const Duration(milliseconds: 30));

    expect(controller.draft.contact.colorId, 'black');
  });

  test(
    'a stale single-model auto-select cannot clobber a newer make change',
    () async {
      final controller = ListingFormController(
        ownerId: 42,
        catalog: const _Catalog(
          makes: [bmw, audi],
          models: {
            'bmw': [x5],
            'audi': [a6],
          },
        ),
        drafts: _MemoryDraftStore(),
        autoSelectDelay: const Duration(milliseconds: 5),
      );
      await controller.initialize();

      await controller.selectMake(bmw);
      // Before BMW's single-model auto-select can fire, switch make again.
      await controller.selectMake(audi);
      await Future<void>.delayed(const Duration(milliseconds: 30));

      // Audi also has a single model, so it auto-selects — but the stale
      // BMW->X5 timer must not have fired in between.
      expect(controller.draft.makeId, 'audi');
      expect(controller.draft.modelId, 'a6');
    },
  );

  test('a vehicle with no fuel type or transmission catalog data still gets '
      'a fallback list, instead of leaving the user stuck forever', () async {
    final controller = ListingFormController(
      ownerId: 42,
      catalog: const _Catalog(
        makes: [bmw],
        models: {
          'bmw': [x5],
        },
        profile: ListingVehicleProfile(),
      ),
      drafts: _MemoryDraftStore(),
      autoSelectDelay: Duration.zero,
    );
    await controller.initialize();
    await controller.selectMake(bmw);
    await controller.selectModel(x5);

    expect(controller.profile.fuelTypes, fallbackFuelTypes);
    expect(controller.profile.transmissions, fallbackTransmissions);

    await controller.selectFuelType(fallbackFuelTypes.first);
    await controller.selectTransmission(fallbackTransmissions.first);
    await controller.selectYear(2024);

    // No modification data either, so the free-entry boxes are the only
    // way to answer these — matches web's AMG One case requiring both.
    expect(controller.canContinueVehicleStep, isFalse);
    await controller.updateEngineSize('2.0');
    await controller.updateHorsepower('150');

    expect(controller.canContinueVehicleStep, isTrue);
  });

  test('a vehicle with real fuel type and transmission data keeps it — no '
      'fallback substitution when the catalog already answers both', () async {
    final controller = ListingFormController(
      ownerId: 42,
      catalog: _Catalog(
        makes: const [bmw],
        models: const {
          'bmw': [x5],
        },
        profile: const ListingVehicleProfile(
          fuelTypes: [ListingCatalogOption(id: 'petrol', name: 'Benzin')],
          transmissions: [
            ListingCatalogOption(id: 'auto', name: 'Avtomat (AT)'),
          ],
        ),
      ),
      drafts: _MemoryDraftStore(),
      autoSelectDelay: Duration.zero,
    );
    await controller.initialize();
    await controller.selectMake(bmw);
    await controller.selectModel(x5);
    await controller.selectYear(2023);
    await Future<void>.delayed(const Duration(milliseconds: 10));

    expect(controller.profile.fuelTypes, [
      const ListingCatalogOption(id: 'petrol', name: 'Benzin'),
    ]);
    expect(controller.draft.vehicle.fuelTypeId, 'petrol');
  });

  test(
    'typed engine size and horsepower survive a later cascade step — '
    'reconciling the profile after picking gear/transmission/etc. used to '
    'silently reset them back to empty, since _reconcile rebuilt the whole '
    'selection from a blank one instead of carrying the caller\'s values',
    () async {
      final controller = ListingFormController(
        ownerId: 42,
        catalog: _Catalog(
          makes: const [bmw],
          models: const {
            'bmw': [x5],
          },
        ),
        drafts: _MemoryDraftStore(),
        autoSelectDelay: Duration.zero,
      );
      await controller.initialize();
      await controller.selectMake(bmw);
      await controller.selectModel(x5);
      await controller.selectYear(2023);
      await Future<void>.delayed(const Duration(milliseconds: 10));

      // _Catalog's default profile has exactly one fuel type and one
      // transmission, both already auto-selected by now.
      expect(controller.draft.vehicle.fuelTypeId, 'petrol');
      expect(controller.draft.vehicle.transmissionId, 'automatic');

      await controller.updateEngineSize('2.4');
      await controller.updateHorsepower('188');
      expect(controller.draft.vehicle.engineSize, '2.4');
      expect(controller.draft.vehicle.horsepower, '188');

      // Re-answering an earlier cascade field reloads and reconciles the
      // profile against it — exactly what picking gear/transmission/
      // modification for real does on every step, not just this one.
      await controller.selectTransmission(
        const ListingCatalogOption(id: 'automatic', name: 'Avtomat (AT)'),
      );

      expect(controller.draft.vehicle.engineSize, '2.4');
      expect(controller.draft.vehicle.horsepower, '188');
    },
  );

  test('doors and seats auto-filled from a modification survive a later '
      'cascade step too — same reconciliation bug class as engine size/'
      'horsepower, just reached through selectModification instead of '
      'manual typing', () async {
    final controller = ListingFormController(
      ownerId: 42,
      catalog: _Catalog(
        makes: const [bmw],
        models: const {
          'bmw': [x5],
        },
        profile: const ListingVehicleProfile(
          fuelTypes: [ListingCatalogOption(id: 'petrol', name: 'Benzin')],
          transmissions: [
            ListingCatalogOption(id: 'automatic', name: 'Avtomat (AT)'),
          ],
          modifications: [
            ListingCatalogOption(
              id: 'mod1',
              name: 'xDrive40i',
              doors: 4,
              seats: 5,
            ),
          ],
        ),
      ),
      drafts: _MemoryDraftStore(),
      autoSelectDelay: Duration.zero,
    );
    await controller.initialize();
    await controller.selectMake(bmw);
    await controller.selectModel(x5);
    await controller.selectYear(2023);
    await Future<void>.delayed(const Duration(milliseconds: 10));

    // Fuel type, transmission and the single modification all
    // auto-select in sequence, the last one filling doors/seats.
    expect(controller.draft.vehicle.modificationId, 'mod1');
    expect(controller.draft.vehicle.doors, '4');
    expect(controller.draft.vehicle.seats, '5');

    // Re-answering an earlier cascade field reloads and reconciles the
    // profile against it — must not clobber doors/seats either.
    await controller.selectTransmission(
      const ListingCatalogOption(id: 'automatic', name: 'Avtomat (AT)'),
    );

    expect(controller.draft.vehicle.doors, '4');
    expect(controller.draft.vehicle.seats, '5');
  });

  test('a single available seat count auto-selects, matching every other '
      'single-option cascade field', () async {
    final controller = ListingFormController(
      ownerId: 42,
      catalog: _Catalog(
        makes: const [bmw],
        models: const {
          'bmw': [x5],
        },
        profile: const ListingVehicleProfile(
          fuelTypes: [ListingCatalogOption(id: 'petrol', name: 'Benzin')],
          transmissions: [
            ListingCatalogOption(id: 'automatic', name: 'Avtomat (AT)'),
          ],
          seats: [5],
        ),
      ),
      drafts: _MemoryDraftStore(),
      autoSelectDelay: Duration.zero,
    );
    await controller.initialize();
    await controller.selectMake(bmw);
    await controller.selectModel(x5);
    await controller.selectYear(2023);
    await Future<void>.delayed(const Duration(milliseconds: 10));

    expect(controller.draft.vehicle.seats, '5');
  });

  test(
    'a single available seat count does NOT auto-select while fuel type '
    '(a real, multi-option choice) is still unanswered — the profile\'s '
    'seat counts are often resolvable before fuel type is even picked, '
    'and seats answering itself first read as the cascade running out of '
    'order, matching web\'s own gate (vehicleCoreReady) on this field',
    () async {
      final controller = ListingFormController(
        ownerId: 42,
        catalog: _Catalog(
          makes: const [bmw],
          models: const {
            'bmw': [x5],
          },
          profile: const ListingVehicleProfile(
            fuelTypes: [
              ListingCatalogOption(id: 'petrol', name: 'Benzin'),
              ListingCatalogOption(id: 'diesel', name: 'Dizel'),
            ],
            transmissions: [
              ListingCatalogOption(id: 'automatic', name: 'Avtomat (AT)'),
            ],
            seats: [5],
          ),
        ),
        drafts: _MemoryDraftStore(),
        autoSelectDelay: Duration.zero,
      );
      await controller.initialize();
      await controller.selectMake(bmw);
      await controller.selectModel(x5);
      await controller.selectYear(2023);
      await Future<void>.delayed(const Duration(milliseconds: 10));

      expect(controller.draft.vehicle.fuelTypeId, isNull);
      expect(
        controller.draft.vehicle.seats,
        isEmpty,
        reason:
            'seats must wait for fuel type (and the rest of the specs '
            'cascade) to be answered first, even though it alone has '
            'exactly one option',
      );

      await controller.selectFuelType(
        const ListingCatalogOption(id: 'petrol', name: 'Benzin'),
      );
      await Future<void>.delayed(const Duration(milliseconds: 10));

      expect(
        controller.draft.vehicle.seats,
        '5',
        reason:
            'once the rest of the cascade catches up, seats is free to '
            'auto-select on its own, same as any other single-option field',
      );
    },
  );

  test('clearing an answered field pauses the auto-select cascade — gear and '
      'transmission (each with exactly one option) do not silently refill '
      'themselves the moment fuel type is cleared, only once the user picks '
      'fuel type again', () async {
    final controller = ListingFormController(
      ownerId: 42,
      catalog: _Catalog(
        makes: const [bmw],
        models: const {
          'bmw': [x5],
        },
        profile: const ListingVehicleProfile(
          fuelTypes: [
            ListingCatalogOption(id: 'petrol', name: 'Benzin'),
            ListingCatalogOption(id: 'diesel', name: 'Dizel'),
          ],
          gears: [ListingCatalogOption(id: 'awd', name: 'Tam')],
          transmissions: [
            ListingCatalogOption(id: 'automatic', name: 'Avtomat (AT)'),
          ],
        ),
      ),
      drafts: _MemoryDraftStore(),
      autoSelectDelay: Duration.zero,
    );
    await controller.initialize();
    await controller.selectMake(bmw);
    await controller.selectModel(x5);
    await controller.selectYear(2023);
    await Future<void>.delayed(const Duration(milliseconds: 10));

    // Answer fuel type manually — gear and transmission auto-fill since
    // each has exactly one option.
    await controller.selectFuelType(
      const ListingCatalogOption(id: 'petrol', name: 'Benzin'),
    );
    await Future<void>.delayed(const Duration(milliseconds: 10));
    expect(controller.draft.vehicle.gearId, 'awd');
    expect(controller.draft.vehicle.transmissionId, 'automatic');
    expect(controller.cascadePaused, isFalse);

    // Clear fuel type — this resets gear/transmission too (they no
    // longer necessarily apply), and must pause the cascade.
    await controller.selectFuelType(null);
    expect(controller.cascadePaused, isTrue);
    expect(controller.draft.vehicle.fuelTypeId, isNull);
    expect(controller.draft.vehicle.gearId, isNull);
    expect(controller.draft.vehicle.transmissionId, isNull);

    // Even after the auto-select delay elapses, nothing refills itself
    // while paused.
    await Future<void>.delayed(const Duration(milliseconds: 10));
    expect(controller.draft.vehicle.gearId, isNull);
    expect(controller.draft.vehicle.transmissionId, isNull);

    // The user picks fuel type again — this is a real selection, so it
    // resumes the cascade, and gear/transmission are free to auto-fill
    // once more.
    await controller.selectFuelType(
      const ListingCatalogOption(id: 'petrol', name: 'Benzin'),
    );
    expect(controller.cascadePaused, isFalse);
    await Future<void>.delayed(const Duration(milliseconds: 10));
    expect(controller.draft.vehicle.gearId, 'awd');
    expect(controller.draft.vehicle.transmissionId, 'automatic');
  });

  test('a single available market auto-selects, matching every other '
      'single-option cascade field', () async {
    final controller = ListingFormController(
      ownerId: 42,
      catalog: const _Catalog(
        makes: [],
        models: {},
        markets: [ListingCatalogOption(id: '4', name: 'Yaponiya')],
      ),
      drafts: _MemoryDraftStore(),
      autoSelectDelay: Duration.zero,
    );
    await controller.initialize();
    await Future<void>.delayed(const Duration(milliseconds: 10));

    expect(controller.markets, [
      const ListingCatalogOption(id: '4', name: 'Yaponiya'),
    ]);
    expect(controller.draft.disclosure.marketId, '4');
  });

  test('does not auto-select a market when the vehicle has more than one '
      'option', () async {
    final controller = ListingFormController(
      ownerId: 42,
      catalog: const _Catalog(
        makes: [],
        models: {},
        markets: [
          ListingCatalogOption(id: '2', name: 'Avropa'),
          ListingCatalogOption(id: '4', name: 'Yaponiya'),
        ],
      ),
      drafts: _MemoryDraftStore(),
      autoSelectDelay: Duration.zero,
    );
    await controller.initialize();
    await Future<void>.delayed(const Duration(milliseconds: 10));

    expect(controller.draft.disclosure.marketId, isNull);
  });

  test('selectMarket, toggleExtra and the condition disclosure setters all '
      'persist to the draft', () async {
    final drafts = _MemoryDraftStore();
    final controller = ListingFormController(
      ownerId: 42,
      catalog: const _Catalog(
        makes: [],
        models: {},
        extras: [
          ListingCatalogOption(id: 'abs', name: 'ABS'),
          ListingCatalogOption(id: 'lyuk', name: 'Lyuk'),
        ],
      ),
      drafts: drafts,
      autoSelectDelay: Duration.zero,
    );
    await controller.initialize();

    await controller.selectMarket(
      const ListingCatalogOption(id: '2', name: 'Avropa'),
    );
    await controller.toggleExtra('abs');
    await controller.toggleExtra('lyuk');
    await controller.toggleExtra('abs');
    await controller.setHasHit(true);
    await controller.setPainted(true);
    await controller.setForParts(false);
    await controller.setVin('WBABA91060AL12345');

    expect(controller.draft.disclosure.marketId, '2');
    expect(controller.draft.disclosure.extraIds, ['lyuk']);
    expect(controller.draft.disclosure.hasHit, isTrue);
    expect(controller.draft.disclosure.painted, isTrue);
    expect(controller.draft.disclosure.forParts, isFalse);
    expect(controller.draft.disclosure.vin, 'WBABA91060AL12345');
    expect(drafts.value?.disclosure.marketId, '2');

    await controller.selectMarket(null);
    expect(controller.draft.disclosure.marketId, isNull);
    expect(controller.draft.disclosure.marketName, isNull);
  });

  test('canContinueAppearanceStep requires the vehicle step done and a '
      'color chosen', () async {
    final controller = ListingFormController(
      ownerId: 42,
      catalog: _Catalog(
        makes: const [bmw],
        models: const {
          'bmw': [x5],
        },
      ),
      drafts: _MemoryDraftStore(),
      autoSelectDelay: Duration.zero,
    );
    await controller.initialize();

    expect(controller.canContinueAppearanceStep, isFalse);

    await controller.selectMake(bmw);
    await controller.selectModel(x5);
    await controller.selectYear(2024);
    await Future<void>.delayed(const Duration(milliseconds: 10));

    // No modification data in this fake, so engine size/horsepower still
    // need a manual answer even after fuel/transmission auto-select.
    await controller.updateEngineSize('2.0');
    await controller.updateHorsepower('150');

    expect(
      controller.canContinueVehicleStep,
      isTrue,
      reason: 'fuel/transmission auto-selected from the single-option fake',
    );
    expect(
      controller.canContinueAppearanceStep,
      isFalse,
      reason: 'no color catalog in this fake, so none is ever chosen',
    );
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

final class _UnreachableListings implements ListingRepository {
  const _UnreachableListings();

  @override
  Future<Result<ListingDraft>> editDraft(int listingId) =>
      throw StateError('must not hit the server when a local draft exists');

  @override
  Future<Result<ManagedListingPage>> mine({int page = 0, int size = 20}) =>
      throw UnimplementedError();

  @override
  Future<Result<CarResponse>> save({
    required CreateCarRequest request,
    required String submissionKey,
    int? listingId,
  }) => throw UnimplementedError();

  @override
  Future<Result<ListingCustomsPreview>> customsPreview(
    ListingCustomsQuery query,
  ) async => const Success(ListingCustomsPreview(totalAzn: 11000));

  @override
  Future<Result<ListingPriceAssessment>> assessPrice(
    ListingPriceAssessmentQuery query,
  ) async =>
      const Success(ListingPriceAssessment(available: false, outlier: false));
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
        engineSize: '2.0',
        horsepower: '150',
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

  @override
  Future<Result<ListingCustomsPreview>> customsPreview(
    ListingCustomsQuery query,
  ) async => const Success(ListingCustomsPreview(totalAzn: 11000));

  @override
  Future<Result<ListingPriceAssessment>> assessPrice(
    ListingPriceAssessmentQuery query,
  ) async =>
      const Success(ListingPriceAssessment(available: false, outlier: false));
}

final class _Catalog implements ListingCatalogRepository {
  const _Catalog({
    required this.makes,
    required this.models,
    this.profile = const ListingVehicleProfile(
      fuelTypes: [ListingCatalogOption(id: 'petrol', name: 'Benzin')],
      transmissions: [
        ListingCatalogOption(id: 'automatic', name: 'Avtomat (AT)'),
      ],
    ),
    this.markets = const [],
    this.extras = const [],
  });

  final List<ListingCatalogOption> makes;
  final Map<String, List<ListingCatalogOption>> models;
  final ListingVehicleProfile profile;
  final List<ListingCatalogOption> markets;
  final List<ListingCatalogOption> extras;

  @override
  Future<Result<List<ListingCatalogOption>>> getColors() async =>
      const Success([]);
  @override
  Future<Result<List<ListingCatalogOption>>> getMarkets() async =>
      Success(markets);

  @override
  Future<Result<List<ListingCatalogOption>>> getExtras() async =>
      Success(extras);
  @override
  Future<Result<List<int>>> getEngineVolumes() async => const Success([]);

  @override
  Future<Result<List<ListingCatalogOption>>> getCities({
    String? search,
  }) async => const Success([]);

  @override
  Future<Result<List<ListingCatalogOption>>> getMakes({String? search}) async =>
      Success(makes);

  @override
  Future<Result<ListingCatalogGroupedOptions>> getMakesGrouped() async {
    final result = await getMakes();
    return switch (result) {
      Success(value: final loaded) => Success((
        popular: loaded,
        other: const <ListingCatalogOption>[],
      )),
      Failure(failure: final f) => Failure(f),
    };
  }

  @override
  Future<Result<List<ListingCatalogOption>>> getModels(String makeId) async =>
      Success(models[makeId] ?? const []);

  @override
  Future<Result<ListingVehicleProfile>> getProfile(
    ListingVehicleProfileQuery query,
  ) async => Success(profile);
}

final class _DeferredCatalog implements ListingCatalogRepository {
  final bmw = Completer<Result<List<ListingCatalogOption>>>();
  final audi = Completer<Result<List<ListingCatalogOption>>>();

  @override
  Future<Result<List<ListingCatalogOption>>> getColors() async =>
      const Success([]);
  @override
  Future<Result<List<ListingCatalogOption>>> getMarkets() async =>
      const Success([]);

  @override
  Future<Result<List<ListingCatalogOption>>> getExtras() async =>
      const Success([]);
  @override
  Future<Result<List<int>>> getEngineVolumes() async => const Success([]);

  @override
  Future<Result<List<ListingCatalogOption>>> getCities({
    String? search,
  }) async => const Success([]);

  @override
  Future<Result<List<ListingCatalogOption>>> getMakes({String? search}) async =>
      const Success([bmwOption, audiOption]);

  @override
  Future<Result<ListingCatalogGroupedOptions>> getMakesGrouped() async {
    final result = await getMakes();
    return switch (result) {
      Success(value: final loaded) => Success((
        popular: loaded,
        other: const <ListingCatalogOption>[],
      )),
      Failure(failure: final f) => Failure(f),
    };
  }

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
  Future<Result<List<ListingCatalogOption>>> getMarkets() async =>
      const Success([]);

  @override
  Future<Result<List<ListingCatalogOption>>> getExtras() async =>
      const Success([]);
  @override
  Future<Result<List<int>>> getEngineVolumes() async => const Success([]);

  @override
  Future<Result<List<ListingCatalogOption>>> getCities({
    String? search,
  }) async => const Success([]);

  @override
  Future<Result<List<ListingCatalogOption>>> getMakes({String? search}) async =>
      const Success([ListingCatalogOption(id: 'bmw', name: 'BMW')]);

  @override
  Future<Result<ListingCatalogGroupedOptions>> getMakesGrouped() async {
    final result = await getMakes();
    return switch (result) {
      Success(value: final loaded) => Success((
        popular: loaded,
        other: const <ListingCatalogOption>[],
      )),
      Failure(failure: final f) => Failure(f),
    };
  }

  @override
  Future<Result<List<ListingCatalogOption>>> getModels(String makeId) async =>
      const Success([ListingCatalogOption(id: 'x5', name: 'X5')]);

  @override
  Future<Result<ListingVehicleProfile>> getProfile(
    ListingVehicleProfileQuery query,
  ) async => const Success(
    ListingVehicleProfile(
      generations: [ListingCatalogOption(id: 'g05', name: 'G05')],
      categories: [
        ListingCatalogOption(id: 'suv', name: 'SUV'),
        ListingCatalogOption(id: 'sedan', name: 'Sedan'),
      ],
    ),
  );
}

final class _SingleColorCatalog implements ListingCatalogRepository {
  const _SingleColorCatalog();

  @override
  Future<Result<List<ListingCatalogOption>>> getColors() async =>
      const Success([ListingCatalogOption(id: 'black', name: 'Qara')]);
  @override
  Future<Result<List<ListingCatalogOption>>> getMarkets() async =>
      const Success([]);

  @override
  Future<Result<List<ListingCatalogOption>>> getExtras() async =>
      const Success([]);
  @override
  Future<Result<List<int>>> getEngineVolumes() async => const Success([]);

  @override
  Future<Result<List<ListingCatalogOption>>> getCities({
    String? search,
  }) async => const Success([]);

  @override
  Future<Result<List<ListingCatalogOption>>> getMakes({String? search}) async =>
      const Success([]);

  @override
  Future<Result<ListingCatalogGroupedOptions>> getMakesGrouped() async {
    final result = await getMakes();
    return switch (result) {
      Success(value: final loaded) => Success((
        popular: loaded,
        other: const <ListingCatalogOption>[],
      )),
      Failure(failure: final f) => Failure(f),
    };
  }

  @override
  Future<Result<List<ListingCatalogOption>>> getModels(String makeId) async =>
      const Success([]);

  @override
  Future<Result<ListingVehicleProfile>> getProfile(
    ListingVehicleProfileQuery query,
  ) async => const Success(ListingVehicleProfile());
}
