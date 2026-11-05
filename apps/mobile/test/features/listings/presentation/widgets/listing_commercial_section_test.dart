import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_commercial_details.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft_store.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_policy.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_policy_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_profile.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_form_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_commercial_section.dart';

void main() {
  testWidgets('commercial section persists grid-picked values at 320px', (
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
            child: ListingCommercialSection(controller: controller),
          ),
        ),
      ),
    );
    await tester.enterText(find.byKey(const Key('listingPriceField')), '25000');
    // Zero mileage — condition derives to "new" on its own, same as web;
    // there's no picker to tap anymore.
    await tester.enterText(find.byKey(const Key('listingMileageField')), '0');
    await tester.pumpAndSettle();

    expect(drafts.value?.commercial.price, '25000');
    expect(drafts.value?.commercial.condition, ListingCondition.newVehicle);
    expect(tester.takeException(), isNull);
  });

  testWidgets('condition derives to used for any non-zero mileage', (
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
            child: ListingCommercialSection(controller: controller),
          ),
        ),
      ),
    );

    await tester.enterText(
      find.byKey(const Key('listingMileageField')),
      '42000',
    );
    await tester.pumpAndSettle();

    expect(drafts.value?.commercial.condition, ListingCondition.used);
    expect(find.text('Avtomobilin vəziyyəti'), findsNothing);
  });

  testWidgets('currency and mileage unit toggle inline on the field itself', (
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
            child: ListingCommercialSection(controller: controller),
          ),
        ),
      ),
    );

    // Defaults shown right on the price/mileage fields, not as a
    // separate section below them.
    expect(find.text('AZN'), findsOneWidget);
    expect(find.text('km'), findsOneWidget);

    await tester.tap(find.text('USD'));
    await tester.tap(find.text('mi'));
    await tester.pumpAndSettle();

    expect(drafts.value?.commercial.currency, ListingCurrency.usd);
    expect(drafts.value?.commercial.mileageUnit, ListingMileageUnit.mi);
    expect(tester.takeException(), isNull);
  });

  testWidgets('city picker persists a selected city and badges toggle on tap', (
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
                  ListingCommercialSection(controller: controller),
            ),
          ),
        ),
      ),
    );

    await tester.tap(find.byKey(const Key('listingLocationField')));
    await tester.pumpAndSettle();
    await tester.tap(find.widgetWithText(ActionChip, 'Bakı'));
    await tester.pumpAndSettle();

    await tester.tap(find.byKey(const Key('listingBarterToggle')));
    await tester.tap(find.byKey(const Key('listingCreditToggle')));
    await tester.pumpAndSettle();

    expect(drafts.value?.contact.location, 'Bakı');
    expect(drafts.value?.commercial.barterPossible, isTrue);
    expect(drafts.value?.commercial.creditAvailable, isTrue);

    await tester.tap(find.byKey(const Key('listingBarterToggle')));
    await tester.pumpAndSettle();

    expect(drafts.value?.commercial.barterPossible, isFalse);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'by-order: the customs guide — no choice of "included", origin with '
    '"other countries" by default, ⓘ explanation, buyer preview (2026-11-04)',
    (tester) async {
      final drafts = _Drafts();
      final controller = ListingFormController(
        ownerId: 42,
        catalog: const _Catalog(),
        drafts: drafts,
        autoSelectDelay: Duration.zero,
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
      await controller.selectMake(
        const ListingCatalogOption(id: 'bmw', name: 'BMW'),
      );
      await controller.setAvailableByOrder(true);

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
                    ListingCommercialSection(controller: controller),
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      // No customs choice and no delivered-price field — only the guide.
      expect(find.byKey(const Key('listingCustomsIncluded')), findsNothing);
      expect(find.byKey(const Key('listingBakuDeliveryField')), findsNothing);
      expect(find.text('Gömrük avtomatik hesablanır'), findsOneWidget);
      expect(find.textContaining('Bakı təhvili, gömrüksüz'), findsOneWidget);

      // Where the car comes from: two options, "other countries" by default,
      // each with what it means.
      final other = find.byKey(const Key('listingCustomsOriginOther'));
      final freeTrade = find.byKey(const Key('listingCustomsOriginFreeTrade'));
      expect(other, findsOneWidget);
      expect(
        tester
            .widget<RadioGroup<ListingCustomsOrigin>>(
              find.byType(RadioGroup<ListingCustomsOrigin>),
            )
            .groupValue,
        ListingCustomsOrigin.other,
      );
      expect(find.textContaining('İdxal rüsumu tətbiq olunur'), findsOneWidget);
      expect(find.textContaining('idxal rüsumu tutulmur'), findsOneWidget);

      // Tap the option's title — the ⓘ sits in the same row and opens the list.
      await tester.ensureVisible(freeTrade);
      await tester.tap(
        find.descendant(
          of: freeTrade,
          matching: find.text('Azad ticarət ölkəsi'),
        ),
      );
      await tester.pumpAndSettle();
      expect(
        drafts.value?.commercial.customsOrigin,
        ListingCustomsOrigin.freeTrade,
      );

      // ⓘ opens how it is calculated (a sheet — hover is not a thing on touch).
      await tester.tap(find.byKey(const Key('listingCustomsInfo')));
      await tester.pumpAndSettle();
      expect(
        find.textContaining('Dövlət Gömrük Komitəsinin rəsmi kalkulyatoru'),
        findsOneWidget,
      );
      Navigator.of(tester.element(find.byType(BottomSheet))).pop();
      await tester.pumpAndSettle();

      // No vehicle specs in this draft yet — the preview says what is missing.
      expect(find.text('Alıcı elanda görəcək'), findsOneWidget);
      expect(
        find.byKey(const Key('listingCustomsPreviewStatus')),
        findsOneWidget,
      );
      expect(tester.takeException(), isNull);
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
  }) async => const Success([ListingCatalogOption(id: '1', name: 'Bakı')]);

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

final class _PolicyRepository implements ListingPolicyRepository {
  const _PolicyRepository(this.value);

  final ListingPolicy value;

  @override
  Future<Result<ListingPolicy>> getPolicy() async => Success(value);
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
