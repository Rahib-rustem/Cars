import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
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
  late final TextEditingController _priceMax;

  @override
  void initState() {
    super.initState();
    _vehicles = VehicleFilterController(ref.read(catalogRepositoryProvider))
      ..addListener(_refresh);
    Future<void>.microtask(
      () => _vehicles.initialize(
        make: widget.initial.make,
        model: widget.initial.model,
      ),
    );
    _yearMin = TextEditingController(text: widget.initial.yearMin?.toString());
    _priceMax = TextEditingController(
      text: widget.initial.priceMax?.toString(),
    );
  }

  @override
  void dispose() {
    _vehicles
      ..removeListener(_refresh)
      ..dispose();
    _yearMin.dispose();
    _priceMax.dispose();
    super.dispose();
  }

  void _refresh() {
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.fromLTRB(
        AppSpacing.md,
        AppSpacing.lg,
        AppSpacing.md,
        MediaQuery.viewInsetsOf(context).bottom + AppSpacing.md,
      ),
      child: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              context.l10n.catalogFilter,
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            const SizedBox(height: AppSpacing.lg),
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
              enabled:
                  _vehicles.selectedMake != null && !_vehicles.loadingModels,
              onSelected: _vehicles.selectModel,
            ),
            if (_vehicles.loadingMakes || _vehicles.loadingModels) ...[
              const SizedBox(height: AppSpacing.sm),
              const LinearProgressIndicator(),
            ],
            const SizedBox(height: AppSpacing.md),
            TextField(
              controller: _yearMin,
              keyboardType: TextInputType.number,
              textInputAction: TextInputAction.next,
              decoration: InputDecoration(
                labelText: context.l10n.catalogMinYear,
              ),
            ),
            const SizedBox(height: AppSpacing.md),
            TextField(
              controller: _priceMax,
              keyboardType: TextInputType.number,
              decoration: InputDecoration(
                labelText: context.l10n.catalogMaxPrice,
              ),
            ),
            const SizedBox(height: AppSpacing.lg),
            FilledButton(
              onPressed: () => Navigator.pop(context, _filter),
              child: Text(context.l10n.catalogApplyFilter),
            ),
            TextButton(
              onPressed: () => Navigator.pop(context, const CatalogFilter()),
              child: Text(context.l10n.catalogClearFilter),
            ),
          ],
        ),
      ),
    );
  }

  CatalogFilter get _filter => CatalogFilter(
    make: _vehicles.selectedMake?.name,
    model: _vehicles.selectedModel?.name,
    yearMin: int.tryParse(_yearMin.text),
    priceMax: num.tryParse(_priceMax.text),
  );
}
