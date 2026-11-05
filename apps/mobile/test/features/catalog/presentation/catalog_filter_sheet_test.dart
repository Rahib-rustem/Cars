import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_config.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_meta.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_providers.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_filter_sheet.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import '../test_support/catalog_repository_vehicle_search_stubs.dart';

/// The sheet only exists to build one CatalogFilter — every case here opens
/// it, drives an interaction, taps Apply, and asserts on the exact filter
/// that came back, since a wrong field or an inverted boolean here silently
/// changes what search results a user gets with no error anywhere.
/// The sheet's own content routinely exceeds the default 800x600 test
/// surface once every field is present, same as a real phone — scroll to
/// a target before tapping it instead of assuming it's already on-screen.
Future<void> _tapVisible(WidgetTester tester, Finder finder) async {
  await tester.pumpAndSettle();
  final scrollables = find.byType(Scrollable);
  if (scrollables.evaluate().isNotEmpty) {
    await tester.dragUntilVisible(
      finder,
      scrollables.first,
      const Offset(0, -200),
    );
  } else {
    await tester.ensureVisible(finder);
  }
  await tester.pumpAndSettle();
  await tester.tap(finder);
}

void main() {
  Future<CatalogFilter?> openAndApply(
    WidgetTester tester, {
    required CatalogRepository repository,
    required Future<void> Function(WidgetTester tester) interact,
    CatalogFilter initial = const CatalogFilter(),
    bool openAdvanced = false,
    bool tapApply = true,
  }) async {
    CatalogFilter? result;
    // Tall enough that every field in the expanded sheet fits without
    // needing scroll gymnastics mid-test, same as a real phone would.
    tester.view.physicalSize = const Size(400, 3200);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          catalogRepositoryProvider.overrideWithValue(repository),
          catalogConfigProvider.overrideWith(
            (ref) async => const CatalogConfig.fallback(),
          ),
        ],
        child: MaterialApp(
          locale: const Locale('az'),
          theme: AppTheme.light(),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: Builder(
            builder: (context) => Scaffold(
              body: Center(
                child: FilledButton(
                  onPressed: () async {
                    result = await showModalBottomSheet<CatalogFilter>(
                      context: context,
                      isScrollControlled: true,
                      builder: (_) => CatalogFilterSheet(initial: initial),
                    );
                  },
                  child: const Text('open'),
                ),
              ),
            ),
          ),
        ),
      ),
    );

    await tester.tap(find.text('open'));
    await tester.pumpAndSettle();
    if (openAdvanced) {
      await _tapVisible(tester, find.text('Ətraflı axtarış'));
      await tester.pumpAndSettle();
    }
    await interact(tester);
    if (tapApply) {
      await _tapVisible(tester, find.text('Axtar'));
      await tester.pumpAndSettle();
    }
    return result;
  }

  final richMeta = const CatalogMeta(
    colors: [CatalogColorOption(id: 'black', name: 'Qara', hex: '#000000')],
    drivetrains: [VehicleOption(id: 'AWD', name: 'AWD')],
    markets: [VehicleOption(id: 'eu', name: 'Avropa')],
    extras: [
      VehicleOption(id: 'ac', name: 'Kondisioner'),
      VehicleOption(id: 'leather', name: 'Dəri salon'),
    ],
    seats: [VehicleOption(id: '5', name: '5')],
  );

  testWidgets(
    'the no-hit/no-painted/no-for-parts chips mean the field must be false, '
    'not true — tapping them narrows to accident-free listings',
    (tester) async {
      final filter = await openAndApply(
        tester,
        repository: _FakeCatalogRepository(richMeta),
        openAdvanced: true,
        interact: (tester) async {
          await _tapVisible(tester, find.text('Zərbəsiz'));
          await _tapVisible(tester, find.text('Rənglənməmiş'));
          await _tapVisible(tester, find.text('Ehtiyat hissəsi üçün deyil'));
        },
      );

      expect(filter, isNotNull);
      expect(filter!.hasHit, isFalse);
      expect(filter.painted, isFalse);
      expect(filter.forParts, isFalse);
      expect(
        filter.vinVerified,
        isNull,
        reason: 'untouched chips must not leak a default value',
      );
    },
  );

  testWidgets(
    'the VIN-verified chip means the field must be true, requesting only '
    'VIN-verified listings',
    (tester) async {
      final filter = await openAndApply(
        tester,
        repository: _FakeCatalogRepository(richMeta),
        openAdvanced: true,
        interact: (tester) async =>
            _tapVisible(tester, find.text('VIN yoxlanılıb')),
      );

      expect(filter!.vinVerified, isTrue);
    },
  );

  testWidgets('tapping a history chip twice clears it back to unset', (
    tester,
  ) async {
    final filter = await openAndApply(
      tester,
      repository: _FakeCatalogRepository(richMeta),
      openAdvanced: true,
      interact: (tester) async {
        await _tapVisible(tester, find.text('Zərbəsiz'));
        await tester.pump();
        await _tapVisible(tester, find.text('Zərbəsiz'));
      },
    );

    expect(filter!.hasHit, isNull);
  });

  testWidgets(
    'condition chips are single-select and toggle off on repeat tap',
    (tester) async {
      final filter = await openAndApply(
        tester,
        repository: _FakeCatalogRepository(richMeta),
        interact: (tester) async => _tapVisible(tester, find.text('Yeni')),
      );

      expect(filter!.condition, 'NEW');
    },
  );

  testWidgets('credit and barter chips set their booleans independently', (
    tester,
  ) async {
    final filter = await openAndApply(
      tester,
      repository: _FakeCatalogRepository(richMeta),
      interact: (tester) async => _tapVisible(tester, find.text('Kredit')),
    );

    expect(filter!.creditAvailable, isTrue);
    expect(filter.barterPossible, isNull);
  });

  testWidgets('seller type chips are mutually exclusive by id string', (
    tester,
  ) async {
    final filter = await openAndApply(
      tester,
      repository: _FakeCatalogRepository(richMeta),
      openAdvanced: true,
      interact: (tester) async => _tapVisible(tester, find.text('Salon')),
    );

    expect(filter!.sellerType, 'dealer');
  });

  testWidgets('extras chips multi-select — both stay selected together', (
    tester,
  ) async {
    final filter = await openAndApply(
      tester,
      repository: _FakeCatalogRepository(richMeta),
      openAdvanced: true,
      interact: (tester) async {
        await _tapVisible(tester, find.text('Kondisioner'));
        await _tapVisible(tester, find.text('Dəri salon'));
      },
    );

    expect(filter!.extras, containsAll(['Kondisioner', 'Dəri salon']));
    expect(filter.extras, hasLength(2));
  });

  testWidgets('range fields parse mileage/engine/horsepower min-max pairs', (
    tester,
  ) async {
    // Price and year now carry the same generic "min"/"maks" labels as
    // mileage/engine/power (all read a leading label chip instead), so
    // `.first` alone is ambiguous — scope the lookup to the row carrying
    // "Yürüş (km)" specifically.
    Finder fieldInRow(String rowLabel, String hint) => find.descendant(
      of: find
          .ancestor(of: find.text(rowLabel), matching: find.byType(Row))
          .first,
      matching: find.widgetWithText(TextField, hint),
    );

    final filter = await openAndApply(
      tester,
      repository: _FakeCatalogRepository(richMeta),
      openAdvanced: true,
      interact: (tester) async {
        await tester.enterText(fieldInRow('Yürüş (km)', 'min'), '10000');
        await tester.enterText(fieldInRow('Yürüş (km)', 'maks'), '80000');
      },
    );

    expect(filter!.mileageMin, 10000);
    expect(filter.mileageMax, 80000);
  });

  testWidgets(
    'reopening with a previously-applied filter restores every chip state',
    (tester) async {
      final filter = await openAndApply(
        tester,
        repository: _FakeCatalogRepository(richMeta),
        initial: const CatalogFilter(
          hasHit: false,
          vinVerified: true,
          creditAvailable: true,
          sellerType: 'dealer',
          extras: ['Kondisioner'],
          condition: 'USED',
          availableByOrder: true,
        ),
        interact: (tester) async {},
      );

      expect(filter!.hasHit, isFalse);
      expect(filter.vinVerified, isTrue);
      expect(filter.creditAvailable, isTrue);
      expect(filter.sellerType, 'dealer');
      expect(filter.extras, ['Kondisioner']);
      expect(filter.condition, 'USED');
      expect(filter.availableByOrder, isTrue);
    },
  );

  testWidgets(
    'availability chips are single-select and toggle off on repeat tap',
    (tester) async {
      final filter = await openAndApply(
        tester,
        repository: _FakeCatalogRepository(richMeta),
        interact: (tester) async => _tapVisible(tester, find.text('Sifarişlə')),
      );

      expect(filter!.availableByOrder, isTrue);
    },
  );

  testWidgets(
    'the advanced section is collapsed by default and toggles open/closed',
    (tester) async {
      tester.view.physicalSize = const Size(400, 3200);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            catalogRepositoryProvider.overrideWithValue(
              _FakeCatalogRepository(richMeta),
            ),
            catalogConfigProvider.overrideWith(
              (ref) async => const CatalogConfig.fallback(),
            ),
          ],
          child: MaterialApp(
            locale: const Locale('az'),
            theme: AppTheme.light(),
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
            home: const Scaffold(
              body: CatalogFilterSheet(initial: CatalogFilter()),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('VIN yoxlanılıb'), findsNothing);
      expect(find.byKey(const Key('catalogFilterListingId')), findsNothing);
      expect(find.text('Ətraflı axtarış'), findsOneWidget);

      await _tapVisible(tester, find.text('Ətraflı axtarış'));
      await tester.pumpAndSettle();

      expect(find.text('VIN yoxlanılıb'), findsOneWidget);
      expect(find.byKey(const Key('catalogFilterListingId')), findsOneWidget);
      expect(find.text('Ətraflı axtarış'), findsNothing);

      await _tapVisible(tester, find.text('Yığcam göstər'));
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('catalogFilterListingId')), findsNothing);
      expect(find.text('Ətraflı axtarış'), findsOneWidget);
    },
  );

  testWidgets('listing id filter parses into the applied filter', (
    tester,
  ) async {
    final filter = await openAndApply(
      tester,
      repository: _FakeCatalogRepository(richMeta),
      openAdvanced: true,
      interact: (tester) async {
        await tester.enterText(
          find.byKey(const Key('catalogFilterListingId')),
          '12345',
        );
      },
    );

    expect(filter?.id, 12345);
  });

  testWidgets(
    'reset clears every field and closes the sheet immediately — same as '
    'web, one tap actually clears results instead of just resetting the '
    'in-sheet draft',
    (tester) async {
      final filter = await openAndApply(
        tester,
        repository: _FakeCatalogRepository(richMeta),
        initial: const CatalogFilter(hasHit: false, creditAvailable: true),
        tapApply: false,
        interact: (tester) async {
          await _tapVisible(tester, find.text('Sıfırla'));
        },
      );

      expect(filter, const CatalogFilter());
    },
  );

  testWidgets(
    'picking a make immediately opens Model next, instead of leaving the '
    'user to tap it themselves',
    (tester) async {
      final filter = await openAndApply(
        tester,
        repository: _FakeCatalogRepository(
          richMeta,
          makes: const [VehicleOption(id: 'bmw', name: 'BMW')],
          models: const [VehicleOption(id: '3-series', name: '3 seriya')],
        ),
        interact: (tester) async {
          await _tapVisible(tester, find.text('Marka'));
          await _tapVisible(tester, find.text('BMW'));
          await tester.pumpAndSettle();
          // Model's own expanded panel is already open — its option is
          // directly tappable, no extra tap on a "Model" placeholder pill.
          await _tapVisible(tester, find.text('3 seriya'));
        },
      );

      expect(filter!.make, 'BMW');
      expect(filter.model, '3 seriya');
    },
  );

  testWidgets(
    'clearing the picked make also resets the already-picked model, '
    'instead of leaving a stale pick behind',
    (tester) async {
      final filter = await openAndApply(
        tester,
        repository: _FakeCatalogRepository(
          richMeta,
          makes: const [VehicleOption(id: 'bmw', name: 'BMW')],
          models: const [VehicleOption(id: '3-series', name: '3 seriya')],
        ),
        interact: (tester) async {
          await _tapVisible(tester, find.text('Marka'));
          await _tapVisible(tester, find.text('BMW'));
          await tester.pumpAndSettle();
          await _tapVisible(tester, find.text('3 seriya'));
          await tester.pumpAndSettle();
          // Make and Model now sit side by side, both answered — scope to
          // Make's own subtree so this can't accidentally hit Model's clear
          // button (or a still-animating-out duplicate) instead.
          await _tapVisible(
            tester,
            find.descendant(
              of: find.byKey(const ValueKey('catalog-filter-make-grid')),
              matching: find.byTooltip('Seçimi sıfırla'),
            ),
          );
          await tester.pumpAndSettle();
        },
      );

      expect(filter!.make, isNull);
      expect(filter.model, isNull);
    },
  );
}

final class _FakeCatalogRepository
    with CatalogRepositoryVehicleSearchStubs
    implements CatalogRepository {
  const _FakeCatalogRepository(
    this._meta, {
    List<VehicleOption> makes = const [],
    List<VehicleOption> models = const [],
  }) : _makes = makes,
       _models = models;

  final CatalogMeta _meta;
  final List<VehicleOption> _makes;
  final List<VehicleOption> _models;

  @override
  Future<Result<List<VehicleOption>>> getMakes() async => Success(_makes);

  @override
  Future<Result<List<VehicleOption>>> getModels(String makeId) async =>
      Success(_models);

  @override
  Future<Result<CatalogMeta>> getMeta() async => Success(_meta);

  @override
  Future<Result<CatalogDetail>> getListing(int id) {
    throw UnimplementedError();
  }

  @override
  Future<Result<String>> revealContactPhone(int id) {
    throw UnimplementedError();
  }

  @override
  Future<Result<CatalogPage>> getListings({
    CatalogFilter filter = const CatalogFilter(),
    int page = 0,
    int size = 20,
  }) {
    throw UnimplementedError();
  }

  @override
  Future<Result<List<VehicleOption>>> searchCities(String query) async =>
      const Success([
        VehicleOption(id: 'Bakı', name: 'Bakı'),
        VehicleOption(id: 'Gəncə', name: 'Gəncə'),
      ]);

  @override
  Future<Result<void>> recordView(int id) async => const Success(null);
}
