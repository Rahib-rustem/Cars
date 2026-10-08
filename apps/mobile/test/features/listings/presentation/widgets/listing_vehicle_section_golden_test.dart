@Tags(['golden'])
library;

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

/// Pixel-level regression coverage for the vehicle section's layout —
/// catches things a text/geometry assertion can miss (spacing, borders,
/// colors) and things a live device can't automate (a human comparing
/// screenshots by eye). Compares against the PNGs in
/// listing_vehicle_section_golden_test/ on every run; regenerate them
/// with `flutter test --update-goldens <this file>` after an intentional
/// layout change.
///
/// Goldens are only meaningful compared on a *matching* render
/// environment — font rasterization differs enough between macOS and
/// Linux CI that these should be generated and checked on whichever one
/// is authoritative (this repo generates them on macOS/Flutter 3.44) and
/// re-generated there whenever that changes, not diffed across the two.
void main() {
  Widget app(Widget child) => MaterialApp(
    locale: const Locale('az'),
    localizationsDelegates: AppLocalizations.localizationsDelegates,
    supportedLocales: AppLocalizations.supportedLocales,
    home: Scaffold(body: SingleChildScrollView(child: child)),
  );

  testWidgets('empty vehicle section', (tester) async {
    tester.view.physicalSize = const Size(390, 900);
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
      app(
        AnimatedBuilder(
          animation: controller,
          builder: (context, _) =>
              ListingVehicleSection(controller: controller),
        ),
      ),
    );
    await tester.pumpAndSettle();

    await expectLater(
      find.byType(ListingVehicleSection),
      matchesGoldenFile('listing_vehicle_section_golden_test/empty.png'),
    );
  });

  testWidgets(
    'make, model and year answered — pills pack side by side inside the '
    'Avtomobil card',
    (tester) async {
      tester.view.physicalSize = const Size(390, 900);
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
        app(
          AnimatedBuilder(
            animation: controller,
            builder: (context, _) =>
                ListingVehicleSection(controller: controller),
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Make has two real options — model and year single-option
      // auto-select from there (same fake catalog as
      // listing_vehicle_section_test.dart).
      await tester.tap(find.text('BMW'));
      await tester.pumpAndSettle();

      expect(controller.draft.makeId, 'bmw');
      expect(controller.draft.modelId, 'x5');
      expect(controller.draft.year, 2021);

      await expectLater(
        find.byType(ListingVehicleSection),
        matchesGoldenFile(
          'listing_vehicle_section_golden_test/make_model_year_answered.png',
        ),
      );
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
