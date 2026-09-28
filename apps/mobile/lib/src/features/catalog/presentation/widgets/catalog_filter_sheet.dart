import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_config.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_grouped_makes.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_meta.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_providers.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/filter/vehicle_filter_controller.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/filter/vehicle_option_dropdown.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_city_picker.dart'
    show catalogPopularCityNames;
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_connected_range.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_filter_toggle_chip.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_filter_color_select.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_filter_field.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_option_pill_group.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_quick_filter_chips.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_option_grid.dart';

// Same bounds as web's YearComboField (PrimaryFilterFields.tsx) — a static
// list, not backend-driven, so both platforms show identical choices.
const _yearListFloor = 1970;

List<VehicleOption> _buildYearOptions() {
  final ceiling = DateTime.now().year + 1;
  return [
    for (var year = ceiling; year >= _yearListFloor; year--)
      VehicleOption(id: '$year', name: '$year'),
  ];
}

final _yearOptions = _buildYearOptions();

class CatalogFilterSheet extends ConsumerStatefulWidget {
  const CatalogFilterSheet({required this.initial, super.key});

  final CatalogFilter initial;

  @override
  ConsumerState<CatalogFilterSheet> createState() => _CatalogFilterSheetState();
}

class _CatalogFilterSheetState extends ConsumerState<CatalogFilterSheet> {
  late final VehicleFilterController _vehicles;
  late final TextEditingController _yearMin;
  late final TextEditingController _yearMax;
  late final TextEditingController _priceMin;
  late final TextEditingController _priceMax;
  late final TextEditingController _mileageMin;
  late final TextEditingController _mileageMax;
  late final TextEditingController _engineMin;
  late final TextEditingController _engineMax;
  late final TextEditingController _horsepowerMin;
  late final TextEditingController _horsepowerMax;
  late final TextEditingController _listingId;

  String? _location;

  CatalogMeta _meta = const CatalogMeta();
  bool _loadingMeta = true;

  CatalogGroupedMakes _groupedMakes = const CatalogGroupedMakes();
  bool _makesLoading = true;
  String _makeSearchQuery = '';
  List<VehicleOption> _makeSearchResults = const [];
  bool _makeOtherRevealed = false;
  String _modelSearchQuery = '';
  List<VehicleOption> _modelSearchResults = const [];

  List<VehicleOption> _popularCities = const [];
  bool _citiesLoading = true;
  String _citySearchQuery = '';
  List<VehicleOption> _citySearchResults = const [];

  // Lifted here (not each grid's own internal state) so that while either
  // is actively being picked, it can claim the full row instead of staying
  // squeezed into its 50% half — see _mainSection.
  bool _makeExpanded = false;
  bool _modelExpanded = false;

  String? _condition;
  String? _fuelType;
  String? _transmission;
  String? _drivetrain;
  String? _color;
  int? _doors;
  int? _seats;
  String? _marketId;
  String? _bodyType;
  String? _sellerType;
  late Set<String> _extras;
  bool? _hasHit;
  bool? _painted;
  bool? _forParts;
  bool? _vinVerified;
  bool? _availableByOrder;
  bool _creditAvailable = false;
  bool _barterPossible = false;
  bool _advancedOpen = false;

  CatalogConfig get _catalogConfig =>
      ref.watch(catalogConfigProvider).value ?? const CatalogConfig.fallback();

  @override
  void initState() {
    super.initState();
    final initial = widget.initial;
    _vehicles = VehicleFilterController(ref.read(catalogRepositoryProvider))
      ..addListener(_refresh);
    Future<void>.microtask(
      () => _vehicles.initialize(make: initial.make, model: initial.model),
    );
    Future<void>.microtask(_loadMeta);
    Future<void>.microtask(_loadGroupedMakes);
    Future<void>.microtask(_loadPopularCities);

    _yearMin = TextEditingController(text: initial.yearMin?.toString());
    _yearMax = TextEditingController(text: initial.yearMax?.toString());
    _priceMin = TextEditingController(text: initial.priceMin?.toString());
    _priceMax = TextEditingController(text: initial.priceMax?.toString());
    _mileageMin = TextEditingController(text: initial.mileageMin?.toString());
    _mileageMax = TextEditingController(text: initial.mileageMax?.toString());
    _engineMin = TextEditingController(text: initial.engineSizeMin?.toString());
    _engineMax = TextEditingController(text: initial.engineSizeMax?.toString());
    _horsepowerMin = TextEditingController(
      text: initial.horsepowerMin?.toString(),
    );
    _horsepowerMax = TextEditingController(
      text: initial.horsepowerMax?.toString(),
    );
    _listingId = TextEditingController(text: initial.id?.toString());
    _location = initial.location;

    _condition = initial.condition;
    _fuelType = initial.fuelType;
    _transmission = initial.transmission;
    _drivetrain = initial.drivetrain;
    _color = initial.color;
    _doors = initial.doors;
    _seats = initial.seats;
    _marketId = initial.marketId;
    _bodyType = initial.bodyType;
    _sellerType = initial.sellerType;
    _extras = initial.extras.toSet();
    _hasHit = initial.hasHit;
    _painted = initial.painted;
    _forParts = initial.forParts;
    _vinVerified = initial.vinVerified;
    _availableByOrder = initial.availableByOrder;
    _creditAvailable = initial.creditAvailable ?? false;
    _barterPossible = initial.barterPossible ?? false;
  }

  Future<void> _loadMeta() async {
    final result = await ref.read(catalogRepositoryProvider).getMeta();
    if (!mounted) return;
    setState(() {
      _loadingMeta = false;
      if (result case Success(value: final meta)) _meta = meta;
    });
  }

  Future<void> _loadGroupedMakes() async {
    final result = await ref.read(catalogRepositoryProvider).getGroupedMakes();
    if (!mounted) return;
    setState(() {
      _makesLoading = false;
      if (result case Success(value: final grouped)) _groupedMakes = grouped;
    });
  }

  Future<void> _onMakeSearchChanged(String query) async {
    setState(() => _makeSearchQuery = query);
    if (query.trim().isEmpty) {
      setState(() => _makeSearchResults = const []);
      return;
    }
    final result = await ref.read(catalogRepositoryProvider).searchMakes(query);
    if (!mounted || _makeSearchQuery != query) return;
    if (result case Success(value: final items)) {
      setState(() => _makeSearchResults = items);
    }
  }

  Future<void> _onModelSearchChanged(String query) async {
    setState(() => _modelSearchQuery = query);
    final make = _vehicles.selectedMake;
    if (make == null || query.trim().isEmpty) {
      setState(() => _modelSearchResults = const []);
      return;
    }
    final result = await ref
        .read(catalogRepositoryProvider)
        .searchModels(make.id, query: query);
    if (!mounted || _modelSearchQuery != query) return;
    if (result case Success(value: final items)) {
      setState(() => _modelSearchResults = items);
    }
  }

  Future<void> _loadPopularCities() async {
    final result = await ref.read(catalogRepositoryProvider).searchCities('');
    if (!mounted) return;
    setState(() {
      _citiesLoading = false;
      if (result case Success(value: final items)) {
        // Same shortlist/order as the old city sheet's `popular` — the
        // curated names, in that order, filtered against what actually
        // came back from the backend.
        _popularCities = [
          for (final name in catalogPopularCityNames)
            ...items.where((city) => city.name == name),
        ];
      }
    });
  }

  Future<void> _onCitySearchChanged(String query) async {
    setState(() => _citySearchQuery = query);
    if (query.trim().isEmpty) {
      setState(() => _citySearchResults = const []);
      return;
    }
    final result = await ref
        .read(catalogRepositoryProvider)
        .searchCities(query);
    if (!mounted || _citySearchQuery != query) return;
    if (result case Success(value: final items)) {
      setState(() => _citySearchResults = items);
    }
  }

  /// Guarantees the currently-picked make is findable in the values handed
  /// to ListingOptionGrid — otherwise its collapsed-pill lookup silently
  /// fails for a make that came from search but isn't in the popular set.
  List<VehicleOption> get _makeGridValues {
    final base = _makeSearchQuery.trim().isEmpty
        ? _groupedMakes.popular
        : _makeSearchResults;
    final selected = _vehicles.selectedMake;
    if (selected == null) return base;
    final alreadyListed =
        base.any((m) => m.id == selected.id) ||
        (_makeSearchQuery.trim().isEmpty &&
            _groupedMakes.other.any((m) => m.id == selected.id));
    return alreadyListed ? base : [selected, ...base];
  }

  ListingCatalogOption _vehicleToOption(VehicleOption v) =>
      ListingCatalogOption(id: v.id, name: v.name, logoUrl: v.logoUrl);

  VehicleOption _optionToVehicle(ListingCatalogOption o) =>
      VehicleOption(id: o.id, name: o.name, logoUrl: o.logoUrl);

  @override
  void dispose() {
    _vehicles
      ..removeListener(_refresh)
      ..dispose();
    _yearMin.dispose();
    _yearMax.dispose();
    _priceMin.dispose();
    _priceMax.dispose();
    _mileageMin.dispose();
    _mileageMax.dispose();
    _engineMin.dispose();
    _engineMax.dispose();
    _horsepowerMin.dispose();
    _horsepowerMax.dispose();
    _listingId.dispose();
    super.dispose();
  }

  void _refresh() {
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    // Full-screen route, not a bottom sheet — "filter full ekranı tutsun".
    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: EdgeInsets.fromLTRB(
            AppSpacing.md,
            AppSpacing.xs,
            AppSpacing.md,
            MediaQuery.viewInsetsOf(context).bottom + AppSpacing.sm,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Fixed outside the scrollable body — mirrors web's modal, whose
              // close (X) is reachable at any scroll position instead of
              // scrolling away with the advanced sections.
              _buildSheetHeader(context),
              const SizedBox(height: AppSpacing.xs),
              // Mirrors web's border-b/border-t around the scrollable body —
              // a clear seam between the fixed chrome and the content.
              const Divider(height: 1),
              const SizedBox(height: AppSpacing.sm),
              if (_advancedOpen)
                Expanded(child: _buildScrollBody(context))
              else
                Flexible(
                  child: SingleChildScrollView(
                    child: _buildCompactBody(context),
                  ),
                ),
              const SizedBox(height: AppSpacing.sm),
              const Divider(height: 1),
              const SizedBox(height: AppSpacing.sm),
              // Mirrors web's footer: Apply alone, full width — Reset lives
              // in the fixed header now, de-emphasized next to Search.
              FilledButton.icon(
                onPressed: () => Navigator.pop(context, _filter),
                icon: const Icon(Icons.search),
                label: Text(context.l10n.catalogApplyFilter),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // No drag handle — full-screen route, not a sheet.
  Widget _buildSheetHeader(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      Row(
        children: [
          Expanded(
            child: Text(
              context.l10n.catalogFiltersTitle,
              style: Theme.of(
                context,
              ).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w700),
            ),
          ),
          // De-emphasized text button, not equal weight with Apply — mirrors
          // web's header-based "Sıfırla" (moved out of the footer).
          TextButton(
            onPressed: () => Navigator.pop(context, const CatalogFilter()),
            style: TextButton.styleFrom(
              foregroundColor: Theme.of(context).colorScheme.onSurfaceVariant,
              visualDensity: VisualDensity.compact,
            ),
            child: Text(context.l10n.catalogFilterReset),
          ),
          IconButton(
            tooltip: MaterialLocalizations.of(context).closeButtonTooltip,
            onPressed: () => Navigator.pop(context),
            icon: const Icon(Icons.close),
            visualDensity: VisualDensity.compact,
          ),
        ],
      ),
    ],
  );

  Widget _buildCompactBody(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      ..._mainSection(context, compact: true),
      const SizedBox(height: AppSpacing.xxs),
      Align(
        alignment: Alignment.centerLeft,
        child: TextButton.icon(
          onPressed: () => setState(() => _advancedOpen = true),
          icon: const Icon(Icons.expand_more, size: 20),
          label: Text(_advancedMoreLabel(context)),
          style: TextButton.styleFrom(
            visualDensity: VisualDensity.compact,
            padding: const EdgeInsets.symmetric(horizontal: AppSpacing.xxs),
          ),
        ),
      ),
    ],
  );

  // Year and fuel type moved to _mainSection (see there) — car searchers
  // reach for make/model/year/fuel type first, so those stay in the
  // always-visible primary group instead of behind "Ətraflı axtarış".
  // Body type is what's left of this section's original trio.
  List<Widget> _advancedSpecsSection(BuildContext context) => [
    _SectionLabel(context.l10n.catalogFilterSectionSpecs),
    const SizedBox(height: AppSpacing.xs),
    SizedBox(
      width: double.infinity,
      child: _optionDropdown(
        label: context.l10n.catalogFilterBodyType,
        selectedId: _bodyType,
        options: _bodyTypeOptions(context),
        onSelected: (value) => setState(() => _bodyType = value),
      ),
    ),
  ];

  List<Widget> _advancedHistorySection(BuildContext context) => [
    const SizedBox(height: AppSpacing.md),
    _SectionLabel(context.l10n.catalogFilterSectionHistory),
    const SizedBox(height: AppSpacing.xs),
    _historyChips(context, compact: true),
  ];

  Widget _buildScrollBody(BuildContext context) => SingleChildScrollView(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ..._mainSection(context, compact: true),
        const SizedBox(height: AppSpacing.sm),
        Align(
          alignment: Alignment.centerLeft,
          child: TextButton.icon(
            onPressed: () => setState(() => _advancedOpen = false),
            icon: const Icon(Icons.expand_less, size: 20),
            label: Text(context.l10n.catalogFilterShowCompact),
            style: TextButton.styleFrom(
              visualDensity: VisualDensity.compact,
              padding: const EdgeInsets.symmetric(horizontal: AppSpacing.xxs),
            ),
          ),
        ),
        ..._advancedSpecsSection(context),
        ..._advancedHistorySection(context),
        const SizedBox(height: AppSpacing.md),
        _SectionLabel(context.l10n.catalogFilterSectionTech),
        const SizedBox(height: AppSpacing.xs),
        ..._techSection(context),
        if (_meta.extras.isNotEmpty) ...[
          const SizedBox(height: AppSpacing.md),
          _SectionLabel(context.l10n.catalogFilterExtras),
          const SizedBox(height: AppSpacing.xs),
          _extrasGrid(context, compact: true),
        ],
      ],
    ),
  );

  ListingOptionGrid _makeGrid(
    BuildContext context, {
    required bool fullWidth,
  }) => ListingOptionGrid(
    // Pinned so Flutter never conflates this field's state with
    // Model's (or vice versa) across the Row/single-child layout
    // swap in _mainSection — same class (ListingOptionGrid) can
    // otherwise land at the same tree position either field would.
    key: const ValueKey('catalog-filter-make-grid'),
    label: context.l10n.catalogMake,
    values: _makeGridValues.map(_vehicleToOption).toList(),
    selectedId: _vehicles.selectedMake?.id,
    loading: _makesLoading,
    // Filter context: stays a closed field until tapped, unlike
    // create-listing's guided auto-expand — "markaya klikldikdə grid
    // panel açılmalıdı", not on its own.
    startCollapsed: true,
    fullWidthCollapsed: fullWidth,
    expanded: _makeExpanded,
    onExpandedChanged: (value) => setState(() {
      _makeExpanded = value;
      if (value) _modelExpanded = false;
    }),
    onChanged: (opt) {
      _vehicles.pickMake(_optionToVehicle(opt));
      // "Marka seçdikdə model də açılsın" — picking a make immediately opens
      // Model next, instead of leaving the user to tap it themselves.
      setState(() => _modelExpanded = true);
    },
    onClear: () {
      _vehicles.selectMake(null);
      setState(() {
        _makeSearchQuery = '';
        _makeSearchResults = const [];
        _makeOtherRevealed = false;
        _modelExpanded = false;
      });
    },
    onSearchChanged: _onMakeSearchChanged,
    otherValues: _makeSearchQuery.trim().isEmpty
        ? _groupedMakes.other.map(_vehicleToOption).toList()
        : null,
    otherLabel: context.l10n.catalogAllOtherMakes,
    showOther: _makeOtherRevealed,
    onShowOther: () => setState(() => _makeOtherRevealed = true),
  );

  ListingOptionGrid _modelGrid(BuildContext context) => ListingOptionGrid(
    key: const ValueKey('catalog-filter-model-grid'),
    label: context.l10n.catalogModel,
    // Suggested (most common in the Azerbaijan market) models first, same
    // as the create-listing form's own picker — full list only once
    // searching or "Bütün modellər" was tapped.
    values:
        (_modelSearchQuery.trim().isEmpty
                ? _vehicles.visibleModels
                : _modelSearchResults)
            .map(_vehicleToOption)
            .toList(),
    selectedId: _vehicles.selectedModel?.id,
    loading: _vehicles.loadingModels,
    // Same as make above — only opens on tap, never automatically just
    // because a make was picked.
    startCollapsed: true,
    fullWidthCollapsed: true,
    expanded: _modelExpanded,
    onExpandedChanged: (value) => setState(() {
      _modelExpanded = value;
      if (value) _makeExpanded = false;
    }),
    onChanged: (opt) => _vehicles.pickModel(_optionToVehicle(opt)),
    onClear: () {
      _vehicles.selectModel(null);
      setState(() {
        _modelSearchQuery = '';
        _modelSearchResults = const [];
      });
    },
    onSearchChanged: _onModelSearchChanged,
    otherValues: _modelSearchQuery.trim().isEmpty
        ? _vehicles.otherModels.map(_vehicleToOption).toList()
        : null,
    otherLabel: context.l10n.catalogAllModels,
    showOther: _vehicles.allModelsRevealed,
    onShowOther: _vehicles.revealAllModels,
    forceIconGrid: true,
    fallbackIcon: null,
  );

  List<Widget> _mainSection(BuildContext context, {bool compact = false}) => [
    // Make alone claims the full row until it's answered — "Marka ilk
    // dəfə tam filter sectionu tutsun". Once picked, Make and Model sit
    // side by side at an even 50/50 split — unless one of them is
    // actively being (re)picked, in which case IT claims the full row
    // instead of cramming a 4-column icon grid into half the screen.
    if (_vehicles.selectedMake == null || _makeExpanded)
      _makeGrid(context, fullWidth: true)
    else if (_modelExpanded)
      _modelGrid(context)
    else
      Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(child: _makeGrid(context, fullWidth: true)),
          const SizedBox(width: AppSpacing.xs),
          Expanded(child: _modelGrid(context)),
        ],
      ),
    _filterGap(),
    // Right after make/model — car searchers reach for year and fuel
    // type next, before city/price, so these stay in the always-visible
    // primary group instead of hiding behind "Ətraflı axtarış". A real
    // select (Flutter's own DropdownMenu, via VehicleOptionDropdown —
    // already used below for fuel type/market/body type without issue),
    // not the custom Overlay/LayerLink combo that crashed the sheet twice
    // earlier — that approach is not reattempted here.
    Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(
          context.l10n.catalogFilterYearRange,
          style: Theme.of(context).textTheme.labelMedium?.copyWith(
            fontWeight: FontWeight.w600,
            color: Theme.of(context).colorScheme.onSurfaceVariant,
          ),
        ),
        const SizedBox(height: AppSpacing.xxs),
        Row(
          children: [
            Expanded(
              child: VehicleOptionDropdown(
                label: context.l10n.catalogFilterFrom,
                options: _yearOptions,
                selected: _yearOptions
                    .where((option) => option.name == _yearMin.text)
                    .firstOrNull,
                onSelected: (option) =>
                    setState(() => _yearMin.text = option?.name ?? ''),
              ),
            ),
            const SizedBox(width: AppSpacing.xxs + 2),
            Expanded(
              child: VehicleOptionDropdown(
                label: context.l10n.catalogFilterTo,
                options: _yearOptions,
                selected: _yearOptions
                    .where((option) => option.name == _yearMax.text)
                    .firstOrNull,
                onSelected: (option) =>
                    setState(() => _yearMax.text = option?.name ?? ''),
              ),
            ),
          ],
        ),
      ],
    ),
    _filterGap(),
    SizedBox(
      width: double.infinity,
      child: _optionDropdown(
        label: context.l10n.catalogFilterFuelType,
        selectedId: _fuelType,
        options: _fuelTypeOptions(context),
        onSelected: (value) => setState(() => _fuelType = value),
      ),
    ),
    if (_vehicles.failure != null) ...[
      _filterGap(),
      Row(
        children: [
          Expanded(
            child: Text(
              context.l10n.catalogFilterOptionsError,
              style: TextStyle(color: Theme.of(context).colorScheme.error),
            ),
          ),
          TextButton(
            onPressed: _vehicles.initialize,
            child: Text(context.l10n.catalogRetry),
          ),
        ],
      ),
    ],
    _filterGap(),
    // Same closed-field/tap-to-open card grid as make/model — was a
    // separate popup bottom sheet before, which broke the consistent
    // design language the rest of the panel now has.
    ListingOptionGrid(
      label: context.l10n.catalogFilterLocation,
      values:
          (_citySearchQuery.trim().isEmpty
                  ? _popularCities
                  : _citySearchResults)
              .map(_vehicleToOption)
              .toList(),
      selectedId: _location,
      loading: _citiesLoading,
      startCollapsed: true,
      fullWidthCollapsed: true,
      onChanged: (opt) => setState(() => _location = opt.name),
      onClear: () {
        setState(() {
          _location = null;
          _citySearchQuery = '';
          _citySearchResults = const [];
        });
      },
      onSearchChanged: _onCitySearchChanged,
      forceIconGrid: true,
      fallbackIcon: null,
    ),
    _filterGap(),
    CatalogConnectedRange(
      leadingLabel: context.l10n.catalogFilterPriceRange,
      fromController: _priceMin,
      toController: _priceMax,
      fromLabel: context.l10n.catalogFilterFrom,
      toLabel: context.l10n.catalogFilterTo,
    ),
    _filterGap(AppSpacing.xxs),
    CatalogQuickFilterChips(
      spread: true,
      compact: compact,
      config: _catalogConfig,
      condition: _condition,
      availableByOrder: _availableByOrder,
      creditAvailable: _creditAvailable,
      barterPossible: _barterPossible,
      onConditionChanged: (next) => setState(() => _condition = next),
      onAvailabilityChanged: (next) => setState(() => _availableByOrder = next),
      onCreditChanged: (next) => setState(() => _creditAvailable = next),
      onBarterChanged: (next) => setState(() => _barterPossible = next),
    ),
  ];

  List<Widget> _techSection(BuildContext context) => [
    _listingIdField(context),
    _filterGap(),
    // Short, fixed option lists — pills read and tap faster than opening a
    // select for a handful of choices, same as web's FilterPillGroup. Each
    // its own full-width row (the outer Column already stretches every
    // child) so a longer list never wraps onto two lines sharing a row
    // with something unrelated.
    CatalogOptionPillGroup(
      label: context.l10n.catalogFilterTransmission,
      options: _transmissionOptions(context),
      selectedId: _transmission,
      onChanged: (value) => setState(() => _transmission = value),
    ),
    _filterGap(),
    CatalogOptionPillGroup(
      label: context.l10n.catalogFilterDrivetrain,
      options: _meta.drivetrains
          .map((option) => VehicleOption(id: option.name, name: option.name))
          .toList(),
      selectedId: _drivetrain,
      onChanged: (value) => setState(() => _drivetrain = value),
    ),
    _filterGap(),
    CatalogFilterColorSelect(
      label: context.l10n.catalogFilterColor,
      colors: _meta.colors,
      value: _color,
      enabled: !_loadingMeta,
      onChanged: (value) => setState(() => _color = value),
    ),
    _filterGap(),
    _optionDropdown(
      label: context.l10n.catalogFilterMarket,
      selectedId: _marketId,
      options: _meta.markets,
      enabled: !_loadingMeta,
      onSelected: (value) => setState(() => _marketId = value),
    ),
    _filterGap(),
    CatalogOptionPillGroup(
      label: context.l10n.catalogFilterDoors,
      options: const [
        '2',
        '3',
        '4',
        '5',
      ].map((value) => VehicleOption(id: value, name: value)).toList(),
      selectedId: _doors?.toString(),
      minPillWidth: 52,
      onChanged: (value) =>
          setState(() => _doors = value == null ? null : int.tryParse(value)),
    ),
    _filterGap(),
    CatalogOptionPillGroup(
      label: context.l10n.catalogFilterSeats,
      options: _meta.seats
          .where((option) => int.tryParse(option.name) != null)
          .map((option) => VehicleOption(id: option.name, name: option.name))
          .toList(),
      selectedId: _seats?.toString(),
      minPillWidth: 52,
      onChanged: (value) =>
          setState(() => _seats = value == null ? null : int.tryParse(value)),
    ),
    _filterGap(),
    CatalogConnectedRange(
      leadingLabel: context.l10n.catalogFilterMileageRange,
      fromController: _mileageMin,
      toController: _mileageMax,
      fromLabel: context.l10n.catalogFilterFrom,
      toLabel: context.l10n.catalogFilterTo,
    ),
    _filterGap(),
    CatalogConnectedRange(
      leadingLabel: context.l10n.catalogFilterEngineRange,
      fromController: _engineMin,
      toController: _engineMax,
      fromLabel: context.l10n.catalogFilterFrom,
      toLabel: context.l10n.catalogFilterTo,
    ),
    _filterGap(),
    CatalogConnectedRange(
      leadingLabel: context.l10n.catalogFilterPowerRange,
      fromController: _horsepowerMin,
      toController: _horsepowerMax,
      fromLabel: context.l10n.catalogFilterFrom,
      toLabel: context.l10n.catalogFilterTo,
    ),
    _filterGap(),
    if (_catalogConfig.effectiveShowroomProgramEnabled) ...[
      _sellerTypeRow(context),
      _filterGap(),
    ],
  ];

  Widget _historyChips(BuildContext context, {bool compact = false}) =>
      GridView.count(
        crossAxisCount: 2,
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        crossAxisSpacing: AppSpacing.xxs,
        mainAxisSpacing: AppSpacing.xxs,
        childAspectRatio: compact ? 3.8 : 2.8,
        children: [
          CatalogFilterToggleChip(
            label: context.l10n.catalogFilterNoHit,
            active: _hasHit == false,
            compact: compact,
            onPressed: () =>
                setState(() => _hasHit = _hasHit == false ? null : false),
          ),
          CatalogFilterToggleChip(
            label: context.l10n.catalogFilterNoPainted,
            active: _painted == false,
            compact: compact,
            onPressed: () =>
                setState(() => _painted = _painted == false ? null : false),
          ),
          CatalogFilterToggleChip(
            label: context.l10n.catalogFilterNoForParts,
            active: _forParts == false,
            compact: compact,
            onPressed: () =>
                setState(() => _forParts = _forParts == false ? null : false),
          ),
          CatalogFilterToggleChip(
            label: context.l10n.catalogFilterVinVerified,
            active: _vinVerified == true,
            compact: compact,
            onPressed: () => setState(
              () => _vinVerified = _vinVerified == true ? null : true,
            ),
          ),
        ],
      );

  Widget _extrasGrid(BuildContext context, {bool compact = false}) =>
      GridView.count(
        crossAxisCount: 2,
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        crossAxisSpacing: AppSpacing.xxs,
        mainAxisSpacing: AppSpacing.xxs,
        childAspectRatio: compact ? 3.8 : 2.8,
        children: [
          for (final extra in _meta.extras)
            CatalogFilterToggleChip(
              label: extra.name,
              active: _extras.contains(extra.name),
              compact: compact,
              onPressed: () => setState(() {
                if (_extras.contains(extra.name)) {
                  _extras.remove(extra.name);
                } else {
                  _extras.add(extra.name);
                }
              }),
            ),
        ],
      );

  Widget _listingIdField(BuildContext context) => TextField(
    key: const Key('catalogFilterListingId'),
    controller: _listingId,
    keyboardType: TextInputType.number,
    textInputAction: TextInputAction.next,
    inputFormatters: [FilteringTextInputFormatter.digitsOnly],
    decoration: catalogFilterInputDecoration(
      context,
      label: context.l10n.catalogFilterId,
      floatLabel: _listingId.text.trim().isNotEmpty,
    ),
  );

  Widget _sellerTypeRow(BuildContext context) => Row(
    children: [
      Expanded(
        child: CatalogFilterToggleChip(
          label: context.l10n.catalogFilterSellerDealer,
          active: _sellerType == 'dealer',
          onPressed: () => setState(
            () => _sellerType = _sellerType == 'dealer' ? null : 'dealer',
          ),
        ),
      ),
      const SizedBox(width: AppSpacing.xxs + 2),
      Expanded(
        child: CatalogFilterToggleChip(
          label: context.l10n.catalogFilterSellerPrivate,
          active: _sellerType == 'private',
          onPressed: () => setState(
            () => _sellerType = _sellerType == 'private' ? null : 'private',
          ),
        ),
      ),
    ],
  );

  // Was AppSpacing.xxs (4px) — read as cramped between whole filter fields,
  // not just within a tight cluster like price→quick chips (which still
  // passes xxs explicitly at its own call site).
  SizedBox _filterGap([double height = AppSpacing.sm]) =>
      SizedBox(height: height);

  Widget _optionDropdown({
    required String label,
    required String? selectedId,
    required List<VehicleOption> options,
    required ValueChanged<String?> onSelected,
    bool enabled = true,
  }) {
    final selected = selectedId == null
        ? null
        : options.where((option) => option.id == selectedId).firstOrNull;
    return VehicleOptionDropdown(
      label: label,
      options: options,
      selected: selected,
      enabled: enabled,
      onSelected: (option) => onSelected(option?.id),
    );
  }

  List<VehicleOption> _bodyTypeOptions(BuildContext context) => [
    VehicleOption(id: 'Sedan', name: context.l10n.catalogBodySedan),
    VehicleOption(id: 'Hetçbek', name: context.l10n.catalogBodyHatchback),
    VehicleOption(id: 'Universal', name: context.l10n.catalogBodyWagon),
    VehicleOption(id: 'Kupe', name: context.l10n.catalogBodyCoupe),
    VehicleOption(id: 'Kabriolet', name: context.l10n.catalogBodyCabrio),
    VehicleOption(id: 'Offroader / SUV', name: context.l10n.catalogBodySuv),
    VehicleOption(id: 'Pikap', name: context.l10n.catalogBodyPickup),
    VehicleOption(id: 'Minivan', name: context.l10n.catalogBodyMinivan),
    VehicleOption(id: 'Mikroavtobus', name: context.l10n.catalogBodyMicrobus),
    VehicleOption(id: 'Furqon', name: context.l10n.catalogBodyVan),
  ];

  List<VehicleOption> _fuelTypeOptions(BuildContext context) => [
    VehicleOption(id: 'GASOLINE', name: context.l10n.catalogFuelGasoline),
    VehicleOption(id: 'DIESEL', name: context.l10n.catalogFuelDiesel),
    VehicleOption(id: 'ELECTRIC', name: context.l10n.catalogFuelElectric),
    VehicleOption(id: 'HYBRID', name: context.l10n.catalogFuelHybrid),
    VehicleOption(
      id: 'PLUG_IN_HYBRID',
      name: context.l10n.catalogFuelPlugInHybrid,
    ),
    VehicleOption(id: 'LPG', name: context.l10n.catalogFuelLpg),
    VehicleOption(id: 'CNG', name: context.l10n.catalogFuelCng),
  ];

  List<VehicleOption> _transmissionOptions(BuildContext context) => [
    VehicleOption(id: 'MANUAL', name: context.l10n.catalogTransmissionManual),
    VehicleOption(
      id: 'AUTOMATIC',
      name: context.l10n.catalogTransmissionAutomatic,
    ),
    VehicleOption(id: 'CVT', name: context.l10n.catalogTransmissionCvt),
    VehicleOption(
      id: 'SEMI_AUTOMATIC',
      name: context.l10n.catalogTransmissionSemiAutomatic,
    ),
  ];

  String _advancedMoreLabel(BuildContext context) {
    final count = _filter.advancedCount;
    if (count <= 0) return context.l10n.catalogFilterAdvancedMore;
    return '${context.l10n.catalogFilterAdvancedMore} · $count';
  }

  CatalogFilter get _filter => CatalogFilter(
    id: int.tryParse(_listingId.text.trim()),
    make: _vehicles.appliedMake,
    model: _vehicles.appliedModel,
    yearMin: int.tryParse(_yearMin.text),
    yearMax: int.tryParse(_yearMax.text),
    priceMin: num.tryParse(_priceMin.text),
    priceMax: num.tryParse(_priceMax.text),
    mileageMin: int.tryParse(_mileageMin.text),
    mileageMax: int.tryParse(_mileageMax.text),
    fuelType: _fuelType,
    transmission: _transmission,
    condition: _condition,
    bodyType: _bodyType,
    location: () {
      final city = _location?.trim();
      return city == null || city.isEmpty ? null : city;
    }(),
    availableByOrder: _availableByOrder,
    creditAvailable: _creditAvailable ? true : null,
    barterPossible: _barterPossible ? true : null,
    color: _color,
    drivetrain: _drivetrain,
    engineSizeMin: int.tryParse(_engineMin.text),
    engineSizeMax: int.tryParse(_engineMax.text),
    horsepowerMin: int.tryParse(_horsepowerMin.text),
    horsepowerMax: int.tryParse(_horsepowerMax.text),
    seats: _seats,
    marketId: _marketId,
    sellerType: _sellerType,
    extras: _extras.toList(),
    hasHit: _hasHit,
    painted: _painted,
    forParts: _forParts,
    vinVerified: _vinVerified,
    doors: _doors,
    sort: catalogDefaultSort,
  );
}

class _SectionLabel extends StatelessWidget {
  const _SectionLabel(this.text);

  final String text;

  @override
  Widget build(BuildContext context) => Text(
    text.toUpperCase(),
    style: Theme.of(context).textTheme.labelSmall?.copyWith(
      color: Theme.of(context).colorScheme.onSurfaceVariant,
      fontWeight: FontWeight.w600,
      letterSpacing: 0.6,
    ),
  );
}
