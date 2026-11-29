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
  // R7 (2026-11-26): a complete number with a code that is not issued is named
  // under the field — the stricter check must never just hide the submit button.
  testWidgets('a number with an unissued code shows why; a city line is accepted', (
    tester,
  ) async {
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
            child: ListingContactSection(controller: controller),
          ),
        ),
      ),
    );
    const message =
        'Düzgün mobil və ya şəhər nömrəsi daxil edin (məs: 050 123 45 67, 012 345 67 89).';
    final phone = find.byKey(const Key('listingContactPhoneField'));

    await tester.enterText(phone, '011 123 45');
    await tester.pump();
    expect(find.text(message), findsNothing, reason: 'still typing');

    await tester.enterText(phone, '011 123 45 67');
    await tester.pump();
    expect(find.text(message), findsOneWidget);

    await tester.enterText(phone, '012 345 67 89');
    await tester.pump();
    expect(find.text(message), findsNothing);
    expect(controller.draft.contact.contactPhone, '+994123456789');
  });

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

  // LISTING-MOB-007 (FLOW §9 #16): a dealer's listing carries the salon's name
  // and phone (the server stores them) — the form shows them, locked, as web.
  testWidgets('a dealer sees the salon name/phone, locked and saved to the draft; '
      'a private seller keeps editable fields', (tester) async {
    final drafts = _Drafts();
    final controller = ListingFormController(
      ownerId: 42,
      catalog: const _Catalog(),
      drafts: drafts,
      autoSelectDelay: Duration.zero,
    );
    await controller.initialize();
    Widget app(({String name, String phone})? salon) => MaterialApp(
          locale: const Locale('az'),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: Scaffold(
            body: SingleChildScrollView(
              child: ListingContactSection(controller: controller, salonContact: salon),
            ),
          ),
        );
    TextField field(String key) => tester.widget<TextField>(find.byKey(Key(key)));
    const lockedNote = 'Salon adı və nömrəsi elan üzrə dəyişdirilə bilmir.';

    // private seller (or the salon not loaded yet): editable, nothing prefilled
    await tester.pumpWidget(app(null));
    expect(field('listingContactNameField').enabled, isTrue);
    expect(find.text(lockedNote), findsNothing);
    await tester.enterText(find.byKey(const Key('listingContactNameField')), 'Rahib');
    await tester.pumpAndSettle();

    // the salon arrives (an async load on the screen) → it replaces the typed name
    await tester.pumpWidget(app((name: 'Avtoline Test Motors', phone: '050 000 01 01')));
    await tester.pumpAndSettle();
    expect(field('listingContactNameField').enabled, isFalse);
    expect(field('listingContactPhoneField').enabled, isFalse);
    expect(field('listingContactEmailField').enabled, isTrue, reason: 'email stays the seller\'s');
    expect(find.text(lockedNote), findsNWidgets(2));
    expect(field('listingContactNameField').controller!.text, 'Avtoline Test Motors');
    expect(field('listingContactNameField').maxLength, isNull, reason: 'no counter beside the locked note');
    expect(find.text('20/120'), findsNothing);
    expect(drafts.value?.contact.contactName, 'Avtoline Test Motors');
    expect(drafts.value?.contact.contactPhone, '+994500000101');
    expect(controller.canContinueContactStep, isTrue);
    expect(tester.takeException(), isNull);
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
