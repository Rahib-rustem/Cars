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
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_equipment_section.dart';

void main() {
  testWidgets('equipment section toggles several chips independently', (
    tester,
  ) async {
    final drafts = _Drafts();
    final controller = ListingFormController(
      ownerId: 42,
      catalog: const _Catalog(
        extras: [
          ListingCatalogOption(id: '5', name: 'ABS'),
          ListingCatalogOption(id: '11', name: 'Kondisioner'),
        ],
      ),
      drafts: drafts,
      autoSelectDelay: Duration.zero,
    );
    await controller.initialize();

    await tester.pumpWidget(
      MaterialApp(
        locale: const Locale('az'),
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        home: Scaffold(
          body: SingleChildScrollView(
            child: ListingEquipmentSection(controller: controller),
          ),
        ),
      ),
    );

    await tester.tap(find.text('ABS'));
    await tester.tap(find.text('Kondisioner'));
    await tester.pumpAndSettle();

    expect(drafts.value?.disclosure.extraIds, containsAll(['5', '11']));

    await tester.tap(find.text('ABS'));
    await tester.pumpAndSettle();

    expect(drafts.value?.disclosure.extraIds, ['11']);
    expect(tester.takeException(), isNull);
  });

  testWidgets('renders nothing when the vehicle has no equipment data', (
    tester,
  ) async {
    final controller = ListingFormController(
      ownerId: 42,
      catalog: const _Catalog(extras: []),
      drafts: _Drafts(),
      autoSelectDelay: Duration.zero,
    );
    await controller.initialize();

    await tester.pumpWidget(
      MaterialApp(
        locale: const Locale('az'),
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        home: Scaffold(body: ListingEquipmentSection(controller: controller)),
      ),
    );

    expect(find.text('Avadanlıq'), findsNothing);
  });
}

final class _Catalog implements ListingCatalogRepository {
  const _Catalog({required this.extras});

  final List<ListingCatalogOption> extras;

  @override
  Future<Result<List<ListingCatalogOption>>> getColors() async =>
      const Success([]);

  @override
  Future<Result<List<ListingCatalogOption>>> getMarkets() async =>
      const Success([]);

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
