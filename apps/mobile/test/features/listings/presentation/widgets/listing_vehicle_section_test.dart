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
      expect(controller.draft.vehicle.generationId, 'g05');
      expect(find.text('SUV'), findsOneWidget);
      expect(find.text('Sedan'), findsOneWidget);
      expect(tester.takeException(), isNull);

      await tester.ensureVisible(find.text('SUV'));
      await tester.tap(find.text('SUV'));
      await tester.pumpAndSettle();

      expect(controller.draft.vehicle.categoryId, 'suv');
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
