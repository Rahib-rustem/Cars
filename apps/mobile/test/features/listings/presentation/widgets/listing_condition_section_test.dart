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
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_condition_section.dart';

void main() {
  testWidgets('toggles hit/painted/for-parts independently and persists them', (
    tester,
  ) async {
    final drafts = _Drafts();
    final controller = ListingFormController(
      ownerId: 42,
      catalog: const _Catalog(),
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
            child: AnimatedBuilder(
              animation: controller,
              builder: (context, _) =>
                  ListingConditionSection(controller: controller),
            ),
          ),
        ),
      ),
    );

    await tester.tap(find.byKey(const Key('listingHasHitTile')));
    await tester.tap(find.byKey(const Key('listingForPartsTile')));
    await tester.pumpAndSettle();

    expect(drafts.value?.disclosure.hasHit, isTrue);
    expect(drafts.value?.disclosure.painted, isFalse);
    expect(drafts.value?.disclosure.forParts, isTrue);
    expect(tester.takeException(), isNull);
  });

  testWidgets('an invalid VIN shows an inline error, a valid one clears it', (
    tester,
  ) async {
    final drafts = _Drafts();
    final controller = ListingFormController(
      ownerId: 42,
      catalog: const _Catalog(),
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
            child: AnimatedBuilder(
              animation: controller,
              builder: (context, _) =>
                  ListingConditionSection(controller: controller),
            ),
          ),
        ),
      ),
    );

    await tester.enterText(
      find.byKey(const Key('listingVinField')),
      'TOOSHORT',
    );
    await tester.pumpAndSettle();

    expect(
      find.text(
        'VIN-kod 17 simvoldan ibarət olmalıdır (I, O, Q hərfləri istisna)',
      ),
      findsOneWidget,
    );

    await tester.enterText(
      find.byKey(const Key('listingVinField')),
      'WBABA91060AL12345',
    );
    await tester.pumpAndSettle();

    expect(find.textContaining('17 simvoldan'), findsNothing);
    expect(drafts.value?.disclosure.vin, 'WBABA91060AL12345');
  });

  testWidgets('the VIN help link opens an explanatory dialog', (tester) async {
    final controller = ListingFormController(
      ownerId: 42,
      catalog: const _Catalog(),
      drafts: _Drafts(),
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
            child: AnimatedBuilder(
              animation: controller,
              builder: (context, _) =>
                  ListingConditionSection(controller: controller),
            ),
          ),
        ),
      ),
    );

    await tester.tap(find.text('VIN-kodu haradan tapmaq olar?'));
    await tester.pumpAndSettle();

    expect(find.byType(AlertDialog), findsOneWidget);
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
