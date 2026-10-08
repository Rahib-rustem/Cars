import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft_store.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_profile.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_form_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_vehicle_section.dart';

void main() {
  testWidgets(
    'grid picks a multi-option make, auto-selects the single model, year '
    'and generation, and reveals body type at 320px',
    (tester) async {
      tester.view.physicalSize = const Size(320, 1000);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);

      final controller = ListingFormController(
        ownerId: 42,
        catalog: const _Catalog(),
        drafts: _Drafts(),
        autoSelectDelay: const Duration(milliseconds: 10),
      );
      await controller.initialize();

      await tester.pumpWidget(
        MaterialApp(
          locale: const Locale('az'),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: Scaffold(
            body: SingleChildScrollView(
              child: AnimatedBuilder(
                animation: controller,
                builder: (context, _) =>
                    ListingVehicleSection(controller: controller),
              ),
            ),
          ),
        ),
      );

      // Two makes: a real choice, no auto-select.
      expect(controller.draft.makeId, isNull);
      await tester.tap(find.text('BMW'));
      await tester.pumpAndSettle();

      // The single model and single generation fill in on their own; body
      // type has two options, so it's the first thing still waiting on the
      // user.
      expect(controller.draft.makeId, 'bmw');
      expect(controller.draft.modelId, 'x5');
      expect(controller.draft.year, 2021);
      expect(controller.draft.vehicle.generationId, isNull);
      expect(find.text('SUV'), findsOneWidget);
      expect(find.text('Sedan'), findsOneWidget);
      expect(tester.takeException(), isNull);

      await tester.ensureVisible(find.text('SUV'));
      await tester.tap(find.text('SUV'));
      await tester.pumpAndSettle();

      expect(controller.draft.vehicle.categoryId, 'suv');
      expect(controller.draft.vehicle.generationId, 'g05');
    },
  );

  testWidgets(
    'shows free-entry engine size and horsepower fields once fuel type is '
    'answered, and typing into them persists on the controller',
    (tester) async {
      tester.view.physicalSize = const Size(320, 1400);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);

      final controller = ListingFormController(
        ownerId: 42,
        catalog: const _SingleOptionCatalog(),
        drafts: _Drafts(),
        autoSelectDelay: const Duration(milliseconds: 10),
      );
      await controller.initialize();

      await tester.pumpWidget(
        MaterialApp(
          locale: const Locale('az'),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: Scaffold(
            body: SingleChildScrollView(
              child: AnimatedBuilder(
                animation: controller,
                builder: (context, _) =>
                    ListingVehicleSection(controller: controller),
              ),
            ),
          ),
        ),
      );

      expect(find.text('Mühərrik (L)'), findsNothing);

      await tester.tap(find.text('BMW'));
      await tester.pumpAndSettle();

      // Single-option make/model/generation/category/fuel all auto-select
      // in sequence, unlocking the specs group's free-entry fields.
      expect(controller.draft.vehicle.fuelTypeId, 'GASOLINE');
      expect(find.text('Mühərrik (L)'), findsOneWidget);
      expect(find.text('At gücü'), findsOneWidget);

      await tester.enterText(
        find.widgetWithText(TextFormField, 'Mühərrik (L)'),
        '2.5',
      );
      await tester.enterText(
        find.widgetWithText(TextFormField, 'At gücü'),
        '249',
      );
      await tester.pump();

      expect(controller.draft.vehicle.engineSize, '2.5');
      expect(controller.draft.vehicle.horsepower, '249');
    },
  );

  testWidgets(
    'auto-selecting a modification with real spec data fills engine size '
    '/ horsepower on the controller and hides the manual boxes — the '
    'modification\'s own collapsed pill ("xDrive40i") already carries '
    'that data, matching web, which never shows a separate editable '
    'field once a modification has answered it',
    (tester) async {
      tester.view.physicalSize = const Size(320, 1600);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);

      final controller = ListingFormController(
        ownerId: 42,
        catalog: const _ModificationAutoFillCatalog(),
        drafts: _Drafts(),
        autoSelectDelay: const Duration(milliseconds: 10),
      );
      await controller.initialize();

      await tester.pumpWidget(
        MaterialApp(
          locale: const Locale('az'),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: Scaffold(
            body: SingleChildScrollView(
              child: AnimatedBuilder(
                animation: controller,
                builder: (context, _) =>
                    ListingVehicleSection(controller: controller),
              ),
            ),
          ),
        ),
      );

      await tester.tap(find.text('BMW'));
      await tester.pumpAndSettle();

      // Every cascade field down to the single modification auto-selects
      // on its own — nothing left for the user to tap or type.
      expect(controller.draft.vehicle.modificationId, 'mod1');
      expect(controller.draft.vehicle.engineSize, '3');
      expect(controller.draft.vehicle.horsepower, '340');
      // Doors is never shown as its own field (matches web) — it only
      // ever reaches the backend via this auto-fill.
      expect(controller.draft.vehicle.doors, '4');
      // The modification's own pill carries the spec in its label.
      expect(find.text('xDrive40i'), findsOneWidget);
      // No separate, still-editable box duplicating (and inviting an
      // accidental edit on top of) that same data.
      expect(find.text('Mühərrik (L)'), findsNothing);
      expect(find.text('At gücü'), findsNothing);
      // Seats, unlike engine/hp/doors, stays its own visible field — the
      // user can still confirm or override it (matches web's own seats
      // picker sitting alongside the modification's auto-fill).
      expect(controller.draft.vehicle.seats, '5');
      expect(find.text('Yerlərin sayı'), findsOneWidget);
      expect(find.text('5'), findsOneWidget);

      // The user taps the modification's pill to clear it — live-reported
      // bug: the manual engine/hp boxes reappeared (correct — there's no
      // modification to carry the spec in its pill anymore) but pre-filled
      // with the old modification's values, reading as an already-answered
      // API value even though the box is now a plain editable input.
      await tester.tap(find.text('xDrive40i'));
      await tester.pumpAndSettle();

      expect(controller.draft.vehicle.modificationId, isNull);
      expect(controller.draft.vehicle.engineSize, isEmpty);
      expect(controller.draft.vehicle.horsepower, isEmpty);
      expect(controller.draft.vehicle.doors, isEmpty);
      // Seats keeps its own value — it has an independent picker, unlike
      // engine/hp/doors, which only ever came from the modification.
      expect(controller.draft.vehicle.seats, '5');

      final engineField = tester.widget<TextFormField>(
        find.widgetWithText(TextFormField, 'Mühərrik (L)'),
      );
      final horsepowerField = tester.widget<TextFormField>(
        find.widgetWithText(TextFormField, 'At gücü'),
      );
      expect(engineField.controller?.text ?? '', isEmpty);
      expect(horsepowerField.controller?.text ?? '', isEmpty);
    },
  );

  testWidgets(
    'a modification with no structured spec data (a bare trim name, no '
    'API-supplied engine size/horsepower) leaves the manual boxes visible '
    '— the fallback holds for whatever this vehicle\'s catalog is missing',
    (tester) async {
      tester.view.physicalSize = const Size(320, 1600);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);

      final controller = ListingFormController(
        ownerId: 42,
        catalog: const _ModificationWithoutSpecsCatalog(),
        drafts: _Drafts(),
        autoSelectDelay: const Duration(milliseconds: 10),
      );
      await controller.initialize();

      await tester.pumpWidget(
        MaterialApp(
          locale: const Locale('az'),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: Scaffold(
            body: SingleChildScrollView(
              child: AnimatedBuilder(
                animation: controller,
                builder: (context, _) =>
                    ListingVehicleSection(controller: controller),
              ),
            ),
          ),
        ),
      );

      await tester.tap(find.text('BMW'));
      await tester.pumpAndSettle();

      // The single, spec-less modification still auto-selects...
      expect(controller.draft.vehicle.modificationId, 'baza');
      // ...but with nothing to fill the free-entry fields from, so they
      // must stay on screen for the user to type into by hand.
      expect(controller.draft.vehicle.engineSize, isEmpty);
      expect(controller.draft.vehicle.horsepower, isEmpty);
      expect(find.text('Mühərrik (L)'), findsOneWidget);
      expect(find.text('At gücü'), findsOneWidget);

      await tester.enterText(
        find.widgetWithText(TextFormField, 'Mühərrik (L)'),
        '2.2',
      );
      await tester.enterText(
        find.widgetWithText(TextFormField, 'At gücü'),
        '199',
      );
      await tester.pump();

      expect(controller.draft.vehicle.engineSize, '2.2');
      expect(controller.draft.vehicle.horsepower, '199');
    },
  );

  testWidgets('with more than one valid seat count, the user taps one and it '
      'persists — the picker collapses to a pill exactly like every other '
      'answered catalog field', (tester) async {
    tester.view.physicalSize = const Size(320, 1600);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    final controller = ListingFormController(
      ownerId: 42,
      catalog: const _ManualSeatsCatalog(),
      drafts: _Drafts(),
      autoSelectDelay: const Duration(milliseconds: 10),
    );
    await controller.initialize();

    await tester.pumpWidget(
      MaterialApp(
        locale: const Locale('az'),
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        home: Scaffold(
          body: SingleChildScrollView(
            child: AnimatedBuilder(
              animation: controller,
              builder: (context, _) =>
                  ListingVehicleSection(controller: controller),
            ),
          ),
        ),
      ),
    );

    await tester.tap(find.text('BMW'));
    await tester.pumpAndSettle();

    expect(controller.draft.vehicle.seats, isEmpty);
    expect(find.text('5'), findsOneWidget);
    expect(find.text('7'), findsOneWidget);

    await tester.ensureVisible(find.text('7'));
    await tester.pump();
    await tester.tap(find.text('7'));
    await tester.pumpAndSettle();

    expect(controller.draft.vehicle.seats, '7');
  });

  testWidgets('switching to a make whose profile has no gear options shows '
      'transmission, correctly unanswered, in its place — instead of gear '
      'and transmission sharing an unkeyed list position, which risked '
      'Flutter handing transmission gear\'s leftover Element/State once gear '
      'dropped out of the list at that same index for a different vehicle', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(320, 1600);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    final controller = ListingFormController(
      ownerId: 42,
      catalog: const _TwoVehicleCatalog(),
      drafts: _Drafts(),
      autoSelectDelay: const Duration(milliseconds: 10),
    );
    await controller.initialize();

    await tester.pumpWidget(
      MaterialApp(
        locale: const Locale('az'),
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        home: Scaffold(
          body: SingleChildScrollView(
            child: AnimatedBuilder(
              animation: controller,
              builder: (context, _) =>
                  ListingVehicleSection(controller: controller),
            ),
          ),
        ),
      ),
    );

    await tester.tap(find.text('Hyundai'));
    await tester.pumpAndSettle();

    // Hyundai's profile has two gear options — a real, unanswered pick.
    expect(controller.draft.vehicle.gearId, isNull);
    expect(find.text('Tam'), findsOneWidget);
    await tester.ensureVisible(find.text('Tam'));
    await tester.tap(find.text('Tam'));
    await tester.pumpAndSettle();

    expect(controller.draft.vehicle.gearId, 'awd');
    // Answered gear collapses to a summary pill and reveals transmission
    // right after it (single option, auto-selects).
    expect(controller.draft.vehicle.transmissionId, 'auto-h');

    // Change the make — clears the whole vehicle cascade and re-fetches
    // Kia's profile, whose gears list is empty. Tapping anywhere on the
    // collapsed make pill (its whole InkWell, not just the small X)
    // clears it back to the make picker.
    await tester.ensureVisible(find.text('Hyundai'));
    await tester.tap(find.text('Hyundai'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Kia'));
    await tester.pumpAndSettle();

    expect(controller.draft.vehicle.gearId, isNull);
    // Kia has no gear catalog data at all — the field must not exist,
    // not linger as a stale answered pill from Hyundai.
    expect(find.text('Tam'), findsNothing);
    expect(find.text('Ön'), findsNothing);
    // Transmission now sits where gear used to — it must show as its own,
    // correctly-unanswered field (Kia's transmission has 2 real options),
    // not inherit gear's collapsed/answered look.
    expect(controller.draft.vehicle.transmissionId, isNull);
    expect(find.text('Avtomat'), findsOneWidget);
    expect(find.text('Mexaniki'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}

final class _Catalog implements ListingCatalogRepository {
  const _Catalog();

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
      const Success([
        ListingCatalogOption(id: 'bmw', name: 'BMW'),
        ListingCatalogOption(id: 'audi', name: 'Audi'),
      ]);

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
      years: [2021],
      generations: [ListingCatalogOption(id: 'g05', name: 'G05')],
      categories: [
        ListingCatalogOption(id: 'suv', name: 'SUV'),
        ListingCatalogOption(id: 'sedan', name: 'Sedan'),
      ],
    ),
  );
}

/// Every cascade field this test needs has exactly one option, so it
/// auto-selects on its own (matching web's single-option auto-select), all
/// the way down to fuel type — no manual taps needed to reach the specs
/// group's free-entry engine size / horsepower fields.
final class _SingleOptionCatalog implements ListingCatalogRepository {
  const _SingleOptionCatalog();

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
      years: [2021],
      generations: [ListingCatalogOption(id: 'g05', name: 'G05')],
      categories: [ListingCatalogOption(id: 'suv', name: 'SUV')],
      fuelTypes: [ListingCatalogOption(id: 'GASOLINE', name: 'Benzin')],
    ),
  );
}

/// Two makes whose profiles have a differently-shaped specs group — Hyundai
/// has real gear/drivetrain options, Kia has none — so switching between
/// them changes which fields appear in the Wrap, at what index.
/// Every cascade field, including the modification, has exactly one option
/// — the single modification carries real engineCapacityLiters/powerHp
/// data, matching a vehicle whose catalog trim data is complete.
final class _ModificationAutoFillCatalog implements ListingCatalogRepository {
  const _ModificationAutoFillCatalog();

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
      years: [2024],
      generations: [ListingCatalogOption(id: 'g1', name: 'G05')],
      categories: [ListingCatalogOption(id: 'suv', name: 'SUV')],
      fuelTypes: [ListingCatalogOption(id: 'GASOLINE', name: 'Benzin')],
      gears: [ListingCatalogOption(id: 'awd', name: 'Tam')],
      transmissions: [ListingCatalogOption(id: 'at', name: 'Avtomat')],
      modifications: [
        ListingCatalogOption(
          id: 'mod1',
          name: 'xDrive40i',
          engineCapacityLiters: 3.0,
          powerHp: 340,
          doors: 4,
          seats: 5,
        ),
      ],
      seats: [5],
    ),
  );
}

/// Same cascade as [_ModificationAutoFillCatalog], except the single
/// modification is a bare trim name — no engineCapacityLiters/powerHp at
/// all, matching a vehicle whose catalog entry never got that data typed
/// in on the backend side.
/// Every cascade field auto-selects (single option each) except seats,
/// which has two valid counts and needs a real tap.
final class _ManualSeatsCatalog implements ListingCatalogRepository {
  const _ManualSeatsCatalog();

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
      years: [2024],
      generations: [ListingCatalogOption(id: 'g1', name: 'G05')],
      categories: [ListingCatalogOption(id: 'suv', name: 'SUV')],
      fuelTypes: [ListingCatalogOption(id: 'GASOLINE', name: 'Benzin')],
      gears: [ListingCatalogOption(id: 'awd', name: 'Tam')],
      transmissions: [ListingCatalogOption(id: 'at', name: 'Avtomat')],
      seats: [5, 7],
    ),
  );
}

final class _ModificationWithoutSpecsCatalog
    implements ListingCatalogRepository {
  const _ModificationWithoutSpecsCatalog();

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
      years: [2024],
      generations: [ListingCatalogOption(id: 'g1', name: 'G05')],
      categories: [ListingCatalogOption(id: 'suv', name: 'SUV')],
      fuelTypes: [ListingCatalogOption(id: 'GASOLINE', name: 'Benzin')],
      gears: [ListingCatalogOption(id: 'awd', name: 'Tam')],
      transmissions: [ListingCatalogOption(id: 'at', name: 'Avtomat')],
      modifications: [ListingCatalogOption(id: 'baza', name: 'Baza')],
    ),
  );
}

final class _TwoVehicleCatalog implements ListingCatalogRepository {
  const _TwoVehicleCatalog();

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
      const Success([
        ListingCatalogOption(id: 'hyundai', name: 'Hyundai'),
        ListingCatalogOption(id: 'kia', name: 'Kia'),
      ]);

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
      Success([
        if (makeId == 'hyundai')
          const ListingCatalogOption(id: 'santafe', name: 'Santa Fe')
        else
          const ListingCatalogOption(id: 'sorento', name: 'Sorento'),
      ]);

  @override
  Future<Result<ListingVehicleProfile>> getProfile(
    ListingVehicleProfileQuery query,
  ) async {
    if (query.makeId == 'hyundai') {
      return const Success(
        ListingVehicleProfile(
          years: [2022],
          generations: [ListingCatalogOption(id: 'g1', name: 'IV nəsil')],
          categories: [ListingCatalogOption(id: 'suv1', name: 'SUV')],
          fuelTypes: [ListingCatalogOption(id: 'GASOLINE', name: 'Benzin')],
          gears: [
            ListingCatalogOption(id: 'fwd', name: 'Ön'),
            ListingCatalogOption(id: 'awd', name: 'Tam'),
          ],
          transmissions: [
            ListingCatalogOption(id: 'auto-h', name: 'AT (avtomat)'),
          ],
        ),
      );
    }
    return const Success(
      ListingVehicleProfile(
        years: [2023],
        generations: [ListingCatalogOption(id: 'g2', name: 'IV Restaylinq')],
        categories: [ListingCatalogOption(id: 'suv2', name: 'SUV')],
        fuelTypes: [ListingCatalogOption(id: 'HYBRID', name: 'Hibrid')],
        gears: [],
        transmissions: [
          ListingCatalogOption(id: 'auto', name: 'Avtomat'),
          ListingCatalogOption(id: 'manual', name: 'Mexaniki'),
        ],
      ),
    );
  }
}

final class _Drafts implements ListingDraftStore {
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
