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
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_contact_section.dart';

void main() {
  testWidgets('contact section captures name, phone and optional email at '
      '320px — color, location and description live in their own cards', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(320, 900);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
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
            child: ListingContactSection(controller: controller),
          ),
        ),
      ),
    );

    expect(find.byType(TextField), findsNWidgets(3));
    expect(find.text('Qara'), findsNothing);

    await tester.enterText(
      find.byKey(const Key('listingContactNameField')),
      'Rahib',
    );
    await tester.enterText(
      find.byKey(const Key('listingContactPhoneField')),
      '+994501112233',
    );
    await tester.pumpAndSettle();

    expect(drafts.value?.contact.contactName, 'Rahib');
    expect(drafts.value?.contact.contactPhone, '+994501112233');
    expect(controller.canContinueContactStep, isTrue);
    expect(tester.takeException(), isNull);

    // Email is optional — the step is already valid without it, and
    // filling it in just persists it alongside the rest.
    await tester.enterText(
      find.byKey(const Key('listingContactEmailField')),
      'rahib@example.com',
    );
    await tester.pumpAndSettle();

    expect(drafts.value?.contact.contactEmail, 'rahib@example.com');
    expect(controller.canContinueContactStep, isTrue);
  });
}

final class _Catalog implements ListingCatalogRepository {
  const _Catalog();

  @override
  Future<Result<List<ListingCatalogOption>>> getColors() async =>
      const Success([
        ListingCatalogOption(id: 'black', name: 'Qara'),
        ListingCatalogOption(id: 'white', name: 'Ağ'),
      ]);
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
