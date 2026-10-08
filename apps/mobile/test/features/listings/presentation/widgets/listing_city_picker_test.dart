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
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_city_picker.dart';

void main() {
  testWidgets(
    'shows a placeholder until a city is picked from the search sheet',
    (tester) async {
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
            body: AnimatedBuilder(
              animation: controller,
              builder: (context, _) =>
                  ListingCityPicker(controller: controller),
            ),
          ),
        ),
      );

      expect(find.text('Şəhər seçin'), findsOneWidget);

      await tester.tap(find.byKey(const Key('listingLocationField')));
      await tester.pumpAndSettle();

      // Popular cities render as chips while the search box is empty.
      expect(find.widgetWithText(ActionChip, 'Bakı'), findsOneWidget);
      expect(find.widgetWithText(ActionChip, 'Gəncə'), findsOneWidget);
      // The full/filtered result grid always renders underneath.
      expect(find.widgetWithText(OutlinedButton, 'Bakı'), findsOneWidget);
      expect(find.widgetWithText(OutlinedButton, 'Naxçıvan'), findsOneWidget);

      await tester.tap(find.widgetWithText(ActionChip, 'Bakı'));
      await tester.pumpAndSettle();

      expect(find.text('Bakı'), findsOneWidget);
      expect(drafts.value?.contact.location, 'Bakı');
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('typing filters results after a debounce', (tester) async {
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
          body: AnimatedBuilder(
            animation: controller,
            builder: (context, _) => ListingCityPicker(controller: controller),
          ),
        ),
      ),
    );

    await tester.tap(find.byKey(const Key('listingLocationField')));
    await tester.pumpAndSettle();

    await tester.enterText(
      find.byKey(const Key('listingLocationSearchField')),
      'Gən',
    );
    // Popular chips disappear once there's a search query.
    await tester.pump();
    expect(find.byType(ActionChip), findsNothing);
    await tester.pump(const Duration(milliseconds: 350));
    await tester.pumpAndSettle();

    expect(find.widgetWithText(OutlinedButton, 'Gəncə'), findsOneWidget);
    expect(find.widgetWithText(OutlinedButton, 'Bakı'), findsNothing);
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
  Future<Result<List<ListingCatalogOption>>> getCities({String? search}) async {
    const cities = [
      ListingCatalogOption(id: '1', name: 'Bakı'),
      ListingCatalogOption(id: '2', name: 'Gəncə'),
      ListingCatalogOption(id: '3', name: 'Sumqayıt'),
      ListingCatalogOption(id: '4', name: 'Mingəçevir'),
      ListingCatalogOption(id: '5', name: 'Şirvan'),
      ListingCatalogOption(id: '6', name: 'Naxçıvan'),
    ];
    if (search == null || search.trim().isEmpty) return const Success(cities);
    final query = search.trim().toLowerCase();
    return Success(
      cities.where((city) => city.name.toLowerCase().contains(query)).toList(),
    );
  }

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
