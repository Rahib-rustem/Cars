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
  late final TextEditingController _yearMax;
  late final TextEditingController _priceMin;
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
    _yearMax = TextEditingController(text: widget.initial.yearMax?.toString());
    _priceMin = TextEditingController(
      text: widget.initial.priceMin?.toString(),
    );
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
    _yearMax.dispose();
    _priceMin.dispose();
    _priceMax.dispose();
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
              if (_vehicles.failure != null) ...[
                const SizedBox(height: AppSpacing.sm),
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        context.l10n.catalogFilterOptionsError,
                        style: TextStyle(
                          color: Theme.of(context).colorScheme.error,
                        ),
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
              const SizedBox(height: AppSpacing.lg),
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
      ),
    );
  }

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
  );
}
