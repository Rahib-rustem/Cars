import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_meta.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_providers.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/filter/vehicle_filter_controller.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/filter/vehicle_option_dropdown.dart';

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
  late final TextEditingController _location;

  CatalogMeta _meta = const CatalogMeta();
  bool _loadingMeta = true;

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
  String? _sort;
  late Set<String> _extras;
  bool? _hasHit;
  bool? _painted;
  bool? _forParts;
  bool? _vinVerified;
  bool? _availableByOrder;
  bool _creditAvailable = false;
  bool _barterPossible = false;
  bool _advancedOpen = false;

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
    _location = TextEditingController(text: initial.location);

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
    _sort = initial.sort;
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
    _location.dispose();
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
          AppSpacing.xs,
          AppSpacing.md,
          MediaQuery.viewInsetsOf(context).bottom + AppSpacing.md,
        ),
        // Clear/Search stay pinned to the sheet's bottom edge instead of
        // scrolling away with the filter fields — they're the two actions a
        // user needs reachable at any scroll position.
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Expanded(
              child: SingleChildScrollView(
                child: Column(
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
                    const SizedBox(height: AppSpacing.sm),
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            context.l10n.catalogFilter,
                            style: Theme.of(context).textTheme.headlineSmall
                                ?.copyWith(fontWeight: FontWeight.w700),
                          ),
                        ),
                        IconButton(
                          tooltip: MaterialLocalizations.of(
                            context,
                          ).closeButtonTooltip,
                          onPressed: () => Navigator.pop(context),
                          icon: const Icon(Icons.close),
                        ),
                      ],
                    ),
                    const SizedBox(height: AppSpacing.md),
                    ..._mainSection(context),
                    const SizedBox(height: AppSpacing.md),
                    if (!_advancedOpen)
                      Align(
                        alignment: Alignment.centerLeft,
                        child: TextButton.icon(
                          onPressed: () =>
                              setState(() => _advancedOpen = true),
                          icon: const Icon(Icons.expand_more),
                          label: Text(context.l10n.catalogFilterAdvancedMore),
                        ),
                      ),
                    if (_advancedOpen) ...[
                      const SizedBox(height: AppSpacing.sm),
                      _SectionLabel(context.l10n.catalogFilterSectionTech),
                      const SizedBox(height: AppSpacing.sm),
                      ..._techSection(context),
                      const SizedBox(height: AppSpacing.lg),
                      _SectionLabel(context.l10n.catalogFilterSectionHistory),
                      const SizedBox(height: AppSpacing.sm),
                      _historyChips(context),
                      const SizedBox(height: AppSpacing.lg),
                      _SectionLabel(context.l10n.catalogFilterSectionOther),
                      const SizedBox(height: AppSpacing.sm),
                      ..._otherSection(context),
                      const SizedBox(height: AppSpacing.sm),
                      Align(
                        alignment: Alignment.centerLeft,
                        child: TextButton.icon(
                          onPressed: () =>
                              setState(() => _advancedOpen = false),
                          icon: const Icon(Icons.expand_less),
                          label: Text(context.l10n.catalogFilterShowCompact),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
            const SizedBox(height: AppSpacing.sm),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton(
                    onPressed: () =>
                        Navigator.pop(context, const CatalogFilter()),
                    child: Text(context.l10n.catalogClearFilter),
                  ),
                ),
                const SizedBox(width: AppSpacing.sm),
                Expanded(
                  flex: 2,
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

  List<Widget> _mainSection(BuildContext context) => [
    VehicleOptionDropdown(
      label: context.l10n.catalogMake,
      options: _vehicles.makes,
      selected: _vehicles.selectedMake,
      enabled: !_vehicles.loadingMakes,
      onSelected: _vehicles.selectMake,
    ),
    const SizedBox(height: AppSpacing.md),
    VehicleOptionDropdown(
      label: context.l10n.catalogModel,
      options: _vehicles.models,
      selected: _vehicles.selectedModel,
      enabled: _vehicles.selectedMake != null && !_vehicles.loadingModels,
      onSelected: _vehicles.selectModel,
    ),
    if (_vehicles.loadingMakes || _vehicles.loadingModels) ...[
      const SizedBox(height: AppSpacing.sm),
      const LinearProgressIndicator(),
    ],
    if (_vehicles.failure != null) ...[
      const SizedBox(height: AppSpacing.sm),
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
    const SizedBox(height: AppSpacing.md),
    Wrap(
      spacing: AppSpacing.sm,
      children: [
        ChoiceChip(
          label: Text(context.l10n.catalogConditionNew),
          selected: _condition == 'NEW',
          onSelected: (selected) =>
              setState(() => _condition = selected ? 'NEW' : null),
        ),
        ChoiceChip(
          label: Text(context.l10n.catalogConditionUsed),
          selected: _condition == 'USED',
          onSelected: (selected) =>
              setState(() => _condition = selected ? 'USED' : null),
        ),
      ],
    ),
    const SizedBox(height: AppSpacing.md),
    Row(
      children: [
        Expanded(
          child: _numberField(
            controller: _yearMin,
            label: context.l10n.catalogMinYear,
          ),
        ),
        const SizedBox(width: AppSpacing.sm),
        Expanded(
          child: _numberField(
            controller: _yearMax,
            label: context.l10n.catalogMaxYear,
          ),
        ),
      ],
    ),
    const SizedBox(height: AppSpacing.md),
    Row(
      children: [
        Expanded(
          child: _numberField(
            controller: _priceMin,
            label: context.l10n.catalogMinPrice,
          ),
        ),
        const SizedBox(width: AppSpacing.sm),
        Expanded(
          child: _numberField(
            controller: _priceMax,
            label: context.l10n.catalogMaxPrice,
          ),
        ),
      ],
    ),
    const SizedBox(height: AppSpacing.md),
    Wrap(
      spacing: AppSpacing.sm,
      children: [
        FilterChip(
          label: Text(context.l10n.catalogFilterCredit),
          selected: _creditAvailable,
          onSelected: (selected) => setState(() => _creditAvailable = selected),
        ),
        FilterChip(
          label: Text(context.l10n.catalogFilterBarter),
          selected: _barterPossible,
          onSelected: (selected) => setState(() => _barterPossible = selected),
        ),
      ],
    ),
    const SizedBox(height: AppSpacing.md),
    _optionDropdown(
      label: context.l10n.catalogFilterBodyType,
      selectedId: _bodyType,
      options: _bodyTypeOptions(context),
      onSelected: (value) => setState(() => _bodyType = value),
    ),
    const SizedBox(height: AppSpacing.md),
    _optionDropdown(
      label: context.l10n.catalogFilterFuelType,
      selectedId: _fuelType,
      options: _fuelTypeOptions(context),
      onSelected: (value) => setState(() => _fuelType = value),
    ),
    const SizedBox(height: AppSpacing.md),
    TextField(
      controller: _location,
      textInputAction: TextInputAction.next,
      decoration: InputDecoration(
        labelText: context.l10n.catalogFilterLocation,
      ),
    ),
    const SizedBox(height: AppSpacing.md),
    Align(
      alignment: Alignment.centerLeft,
      child: Text(
        context.l10n.catalogFilterAvailability,
        style: Theme.of(context).textTheme.labelLarge,
      ),
    ),
    const SizedBox(height: AppSpacing.xs),
    Wrap(
      spacing: AppSpacing.sm,
      children: [
        ChoiceChip(
          label: Text(context.l10n.catalogAvailabilityInStock),
          selected: _availableByOrder == false,
          onSelected: (selected) =>
              setState(() => _availableByOrder = selected ? false : null),
        ),
        ChoiceChip(
          label: Text(context.l10n.catalogAvailabilityByOrder),
          selected: _availableByOrder == true,
          onSelected: (selected) =>
              setState(() => _availableByOrder = selected ? true : null),
        ),
      ],
    ),
  ];

  List<Widget> _techSection(BuildContext context) => [
    _optionDropdown(
      label: context.l10n.catalogFilterTransmission,
      selectedId: _transmission,
      options: _transmissionOptions(context),
      onSelected: (value) => setState(() => _transmission = value),
    ),
    const SizedBox(height: AppSpacing.md),
    _optionDropdown(
      label: context.l10n.catalogFilterDrivetrain,
      selectedId: _drivetrain,
      options: _meta.drivetrains
          .map((option) => VehicleOption(id: option.name, name: option.name))
          .toList(),
      enabled: !_loadingMeta,
      onSelected: (value) => setState(() => _drivetrain = value),
    ),
    const SizedBox(height: AppSpacing.md),
    _optionDropdown(
      label: context.l10n.catalogFilterColor,
      selectedId: _color,
      options: _meta.colors
          .map((color) => VehicleOption(id: color.name, name: color.name))
          .toList(),
      enabled: !_loadingMeta,
      onSelected: (value) => setState(() => _color = value),
    ),
    const SizedBox(height: AppSpacing.md),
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
    const SizedBox(height: AppSpacing.md),
    _optionDropdown(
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
    const SizedBox(height: AppSpacing.md),
    _optionDropdown(
      label: context.l10n.catalogFilterMarket,
      selectedId: _marketId,
      options: _meta.markets,
      enabled: !_loadingMeta,
      onSelected: (value) => setState(() => _marketId = value),
    ),
    const SizedBox(height: AppSpacing.md),
    _RangeFields(
      groupLabel: context.l10n.catalogFilterMileageRange,
      fromController: _mileageMin,
      toController: _mileageMax,
      fromLabel: context.l10n.catalogFilterFrom,
      toLabel: context.l10n.catalogFilterTo,
    ),
    const SizedBox(height: AppSpacing.md),
    _RangeFields(
      groupLabel: context.l10n.catalogFilterEngineRange,
      fromController: _engineMin,
      toController: _engineMax,
      fromLabel: context.l10n.catalogFilterFrom,
      toLabel: context.l10n.catalogFilterTo,
    ),
    const SizedBox(height: AppSpacing.md),
    _RangeFields(
      groupLabel: context.l10n.catalogFilterPowerRange,
      fromController: _horsepowerMin,
      toController: _horsepowerMax,
      fromLabel: context.l10n.catalogFilterFrom,
      toLabel: context.l10n.catalogFilterTo,
    ),
  ];

  Widget _historyChips(BuildContext context) => Wrap(
    spacing: AppSpacing.sm,
    runSpacing: AppSpacing.sm,
    children: [
      FilterChip(
        label: Text(context.l10n.catalogFilterNoHit),
        selected: _hasHit == false,
        onSelected: (selected) =>
            setState(() => _hasHit = selected ? false : null),
      ),
      FilterChip(
        label: Text(context.l10n.catalogFilterNoPainted),
        selected: _painted == false,
        onSelected: (selected) =>
            setState(() => _painted = selected ? false : null),
      ),
      FilterChip(
        label: Text(context.l10n.catalogFilterNoForParts),
        selected: _forParts == false,
        onSelected: (selected) =>
            setState(() => _forParts = selected ? false : null),
      ),
      FilterChip(
        label: Text(context.l10n.catalogFilterVinVerified),
        selected: _vinVerified == true,
        onSelected: (selected) =>
            setState(() => _vinVerified = selected ? true : null),
      ),
    ],
  );

  List<Widget> _otherSection(BuildContext context) => [
    Wrap(
      spacing: AppSpacing.sm,
      children: [
        ChoiceChip(
          label: Text(context.l10n.catalogFilterSellerDealer),
          selected: _sellerType == 'dealer',
          onSelected: (selected) =>
              setState(() => _sellerType = selected ? 'dealer' : null),
        ),
        ChoiceChip(
          label: Text(context.l10n.catalogFilterSellerPrivate),
          selected: _sellerType == 'private',
          onSelected: (selected) =>
              setState(() => _sellerType = selected ? 'private' : null),
        ),
      ],
    ),
    const SizedBox(height: AppSpacing.md),
    _optionDropdown(
      label: context.l10n.catalogFilterSort,
      selectedId: _sort,
      options: _sortOptions(context),
      onSelected: (value) => setState(() => _sort = value),
    ),
    if (_meta.extras.isNotEmpty) ...[
      const SizedBox(height: AppSpacing.md),
      Align(
        alignment: Alignment.centerLeft,
        child: Text(
          context.l10n.catalogFilterExtras,
          style: Theme.of(context).textTheme.labelLarge,
        ),
      ),
      const SizedBox(height: AppSpacing.xs),
      Wrap(
        spacing: AppSpacing.sm,
        runSpacing: AppSpacing.sm,
        children: [
          for (final extra in _meta.extras)
            FilterChip(
              label: Text(extra.name),
              selected: _extras.contains(extra.name),
              onSelected: (selected) => setState(() {
                if (selected) {
                  _extras.add(extra.name);
                } else {
                  _extras.remove(extra.name);
                }
              }),
            ),
        ],
      ),
    ],
  ];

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

  List<VehicleOption> _sortOptions(BuildContext context) => [
    VehicleOption(id: 'createdAt,desc', name: context.l10n.catalogSortNewest),
    VehicleOption(id: 'price,asc', name: context.l10n.catalogSortPriceAsc),
    VehicleOption(id: 'price,desc', name: context.l10n.catalogSortPriceDesc),
    VehicleOption(id: 'year,desc', name: context.l10n.catalogSortYearDesc),
    VehicleOption(id: 'mileage,asc', name: context.l10n.catalogSortMileageAsc),
  ];

  Widget _numberField({
    required TextEditingController controller,
    required String label,
  }) => TextField(
    controller: controller,
    keyboardType: TextInputType.number,
    textInputAction: TextInputAction.next,
    decoration: InputDecoration(labelText: label),
  );

  CatalogFilter get _filter => CatalogFilter(
    make: _vehicles.selectedMake?.name,
    model: _vehicles.selectedModel?.name,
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
    location: _location.text.trim().isEmpty ? null : _location.text.trim(),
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
    sort: _sort,
  );
}

class _SectionLabel extends StatelessWidget {
  const _SectionLabel(this.text);

  final String text;

  @override
  Widget build(BuildContext context) => Text(
    text,
    style: Theme.of(context).textTheme.labelLarge?.copyWith(
      color: Theme.of(context).colorScheme.primary,
    ),
  );
}

/// Two number fields sharing a group label — mirrors web's CompactRange.
class _RangeFields extends StatelessWidget {
  const _RangeFields({
    required this.groupLabel,
    required this.fromController,
    required this.toController,
    required this.fromLabel,
    required this.toLabel,
  });

  final String groupLabel;
  final TextEditingController fromController;
  final TextEditingController toController;
  final String fromLabel;
  final String toLabel;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Text(groupLabel, style: Theme.of(context).textTheme.labelLarge),
      const SizedBox(height: AppSpacing.xs),
      Row(
        children: [
          Expanded(
            child: TextField(
              controller: fromController,
              keyboardType: TextInputType.number,
              textInputAction: TextInputAction.next,
              decoration: InputDecoration(labelText: fromLabel),
            ),
          ),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: TextField(
              controller: toController,
              keyboardType: TextInputType.number,
              textInputAction: TextInputAction.next,
              decoration: InputDecoration(labelText: toLabel),
            ),
          ),
        ],
      ),
    ],
  );
}
