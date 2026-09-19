import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_config.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter_defaults.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_grouped_makes.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_meta.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_providers.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/filter/vehicle_filter_controller.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/filter/vehicle_option_dropdown.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_filter_suggest_field.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_city_picker.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_connected_range.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_filter_toggle_chip.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_filter_color_select.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_filter_field.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_quick_filter_chips.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_year_combo_field.dart';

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
  List<String> _popularMakes = catalogPopularMakeNamesFallback;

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
    Future<void>.microtask(_loadPopularMakes);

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

  Future<void> _loadPopularMakes() async {
    final result = await ref.read(catalogRepositoryProvider).getGroupedMakes();
    if (!mounted) return;
    if (result case Success(value: final grouped)) {
      final names = grouped.popular.map((item) => item.name).toList();
      if (names.isNotEmpty) {
        setState(() => _popularMakes = names);
      }
    }
  }

  Future<void> _applyPopularMake(String makeName) async {
    final result = await ref
        .read(catalogRepositoryProvider)
        .searchMakes(makeName);
    if (!mounted) return;
    switch (result) {
      case Success(value: final options):
        final match = options
            .where((item) => item.name.toLowerCase() == makeName.toLowerCase())
            .firstOrNull;
        if (match != null) {
          await _vehicles.pickMake(match);
        } else {
          _vehicles.setMakeText(makeName);
        }
      case Failure():
        _vehicles.setMakeText(makeName);
    }
    setState(() {});
  }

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
    return ConstrainedBox(
      constraints: BoxConstraints(
        maxHeight: MediaQuery.sizeOf(context).height * 0.92,
      ),
      child: Padding(
        padding: EdgeInsets.fromLTRB(
          AppSpacing.md,
          AppSpacing.xxs,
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
                child: SingleChildScrollView(child: _buildCompactBody(context)),
              ),
            const SizedBox(height: AppSpacing.sm),
            const Divider(height: 1),
            const SizedBox(height: AppSpacing.sm),
            Row(
              children: [
                Expanded(
                  // Mirrors web's "Sıfırla" — clears and applies immediately
                  // (pops with an empty filter) rather than just resetting
                  // the in-sheet draft, so one tap actually clears results.
                  child: OutlinedButton(
                    onPressed: () =>
                        Navigator.pop(context, const CatalogFilter()),
                    child: Text(context.l10n.catalogFilterReset),
                  ),
                ),
                const SizedBox(width: AppSpacing.sm),
                Expanded(
                  // Mirrors web's flex-1/flex-1 footer — Reset and Apply are
                  // equal width, not Apply dominating at 2x.
                  child: FilledButton.icon(
                    onPressed: () => Navigator.pop(context, _filter),
                    icon: const Icon(Icons.search),
                    label: Text(context.l10n.catalogApplyFilter),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSheetHeader(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      Center(
        child: Container(
          width: 40,
          height: 4,
          decoration: BoxDecoration(
            color: Theme.of(context).colorScheme.outlineVariant,
            borderRadius: BorderRadius.circular(AppRadii.pill),
          ),
        ),
      ),
      const SizedBox(height: AppSpacing.xs),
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

  List<Widget> _advancedSpecsSection(BuildContext context) => [
    _SectionLabel(context.l10n.catalogFilterSectionSpecs),
    const SizedBox(height: AppSpacing.xs),
    _filterRow([
      CatalogYearComboField(
        label: context.l10n.catalogMinYear,
        controller: _yearMin,
      ),
      CatalogYearComboField(
        label: context.l10n.catalogMaxYear,
        controller: _yearMax,
      ),
    ]),
    _filterGap(),
    _filterRow([
      _optionDropdown(
        label: context.l10n.catalogFilterBodyType,
        selectedId: _bodyType,
        options: _bodyTypeOptions(context),
        onSelected: (value) => setState(() => _bodyType = value),
      ),
      _optionDropdown(
        label: context.l10n.catalogFilterFuelType,
        selectedId: _fuelType,
        options: _fuelTypeOptions(context),
        onSelected: (value) => setState(() => _fuelType = value),
      ),
    ]),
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
        const SizedBox(height: AppSpacing.md),
        _SectionLabel(context.l10n.catalogFilterPopularMakes),
        const SizedBox(height: AppSpacing.xs),
        _popularMakesGrid(context, compact: true),
        const SizedBox(height: AppSpacing.xs),
      ],
    ),
  );

  List<Widget> _mainSection(BuildContext context, {bool compact = false}) => [
    _filterRow([
      CatalogFilterSuggestField(
        label: context.l10n.catalogMake,
        value: _vehicles.makeDisplay,
        disabled: _vehicles.loading,
        logoUrl: _vehicles.selectedMakeLogoUrl,
        onChanged: (text) => setState(() => _vehicles.setMakeText(text)),
        onSelected: (make) async {
          await _vehicles.pickMake(make);
          if (mounted) setState(() {});
        },
        loadSections: _loadMakeSections,
      ),
      CatalogFilterSuggestField(
        label: context.l10n.catalogModel,
        value: _vehicles.modelDisplay,
        disabled: _vehicles.selectedMake == null || _vehicles.loadingModels,
        onChanged: (text) => setState(() => _vehicles.setModelText(text)),
        onSelected: (model) => setState(() => _vehicles.pickModel(model)),
        loadSections: _loadModelSections,
      ),
    ]),
    if (_vehicles.loading || _vehicles.loadingModels) ...[
      _filterGap(),
      const LinearProgressIndicator(),
    ],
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
    CatalogCityPicker(
      value: _location,
      searchCities: (query) =>
          ref.read(catalogRepositoryProvider).searchCities(query),
      onChanged: (next) => setState(() => _location = next),
    ),
    _filterGap(),
    CatalogConnectedRange(
      fromController: _priceMin,
      toController: _priceMax,
      fromLabel: context.l10n.catalogMinPrice,
      toLabel: context.l10n.catalogMaxPrice,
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
    _filterRow([
      _listingIdField(context),
      _optionDropdown(
        label: context.l10n.catalogFilterTransmission,
        selectedId: _transmission,
        options: _transmissionOptions(context),
        onSelected: (value) => setState(() => _transmission = value),
      ),
    ]),
    _filterGap(),
    _filterRow([
      _optionDropdown(
        label: context.l10n.catalogFilterDrivetrain,
        selectedId: _drivetrain,
        options: _meta.drivetrains
            .map((option) => VehicleOption(id: option.name, name: option.name))
            .toList(),
        enabled: !_loadingMeta,
        onSelected: (value) => setState(() => _drivetrain = value),
      ),
      CatalogFilterColorSelect(
        label: context.l10n.catalogFilterColor,
        colors: _meta.colors,
        value: _color,
        enabled: !_loadingMeta,
        onChanged: (value) => setState(() => _color = value),
      ),
    ]),
    _filterGap(),
    _filterRow([
      _optionDropdown(
        label: context.l10n.catalogFilterMarket,
        selectedId: _marketId,
        options: _meta.markets,
        enabled: !_loadingMeta,
        onSelected: (value) => setState(() => _marketId = value),
      ),
      _optionDropdown(
        label: context.l10n.catalogFilterDoors,
        selectedId: _doors?.toString(),
        options: const [
          '2',
          '3',
          '4',
          '5',
        ].map((value) => VehicleOption(id: value, name: value)).toList(),
        onSelected: (value) =>
            setState(() => _doors = value == null ? null : int.tryParse(value)),
      ),
    ]),
    _filterGap(),
    SizedBox(
      width: double.infinity,
      child: _optionDropdown(
        label: context.l10n.catalogFilterSeats,
        selectedId: _seats?.toString(),
        options: _meta.seats
            .where((option) => int.tryParse(option.name) != null)
            .map((option) => VehicleOption(id: option.name, name: option.name))
            .toList(),
        enabled: !_loadingMeta,
        onSelected: (value) =>
            setState(() => _seats = value == null ? null : int.tryParse(value)),
      ),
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

  Widget _popularMakesGrid(BuildContext context, {bool compact = false}) =>
      GridView.count(
        crossAxisCount: 2,
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        crossAxisSpacing: AppSpacing.xxs,
        mainAxisSpacing: AppSpacing.xxs,
        childAspectRatio: compact ? 3.8 : 2.8,
        children: [
          for (final make in _popularMakes)
            CatalogFilterToggleChip(
              label: make,
              active: _vehicles.makeDisplay.toLowerCase() == make.toLowerCase(),
              compact: compact,
              onPressed: () => _applyPopularMake(make),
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

  Widget _filterRow(List<Widget> children) => Row(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      for (var i = 0; i < children.length; i++) ...[
        if (i > 0) const SizedBox(width: AppSpacing.xxs + 2),
        Expanded(child: children[i]),
      ],
    ],
  );

  SizedBox _filterGap([double height = AppSpacing.xxs]) =>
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

  Future<List<CatalogSuggestSection>> _loadMakeSections(String query) async {
    final repository = ref.read(catalogRepositoryProvider);
    if (query.trim().isEmpty) {
      final result = await repository.getGroupedMakes();
      if (result case Success(value: final grouped)) {
        return _groupedMakeSections(grouped);
      }
      return const [];
    }
    final result = await repository.searchMakes(query);
    if (result case Success(value: final items)) {
      if (items.isEmpty) return const [];
      return [CatalogSuggestSection(key: 'search', title: '', items: items)];
    }
    return const [];
  }

  Future<List<CatalogSuggestSection>> _loadModelSections(String query) async {
    final make = _vehicles.selectedMake;
    if (make == null) return const [];
    final result = await ref
        .read(catalogRepositoryProvider)
        .searchModels(make.id, query: query);
    if (result case Success(value: final items)) {
      if (items.isEmpty) return const [];
      return [CatalogSuggestSection(key: 'models', title: '', items: items)];
    }
    return const [];
  }

  List<CatalogSuggestSection> _groupedMakeSections(
    CatalogGroupedMakes grouped,
  ) {
    final sections = <CatalogSuggestSection>[];
    if (grouped.popular.isNotEmpty) {
      sections.add(
        CatalogSuggestSection(
          key: 'popular',
          title: context.l10n.catalogFilterPopularMakes,
          items: grouped.popular,
        ),
      );
    }
    if (grouped.other.isNotEmpty) {
      sections.add(
        CatalogSuggestSection(
          key: 'other',
          title: context.l10n.catalogAllOtherMakes,
          items: grouped.other,
        ),
      );
    }
    return sections;
  }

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
