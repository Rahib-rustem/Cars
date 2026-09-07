import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_filter_field.dart';

class VehicleOptionDropdown extends StatelessWidget {
  const VehicleOptionDropdown({
    required this.label,
    required this.options,
    required this.selected,
    required this.onSelected,
    this.enabled = true,
    super.key,
  });

  final String label;
  final List<VehicleOption> options;
  final VehicleOption? selected;
  final ValueChanged<VehicleOption?> onSelected;
  final bool enabled;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Theme(
      data: theme.copyWith(
        inputDecorationTheme: theme.inputDecorationTheme.copyWith(
          isDense: true,
          contentPadding: const EdgeInsets.symmetric(
            horizontal: 12,
            vertical: 8,
          ),
          constraints: const BoxConstraints(
            minHeight: CatalogFilterMetrics.fieldHeight,
            maxHeight: CatalogFilterMetrics.fieldHeight,
          ),
        ),
      ),
      child: DropdownMenu<VehicleOption>(
        key: ValueKey('${label}_${selected?.id}_${options.length}'),
        width: double.infinity,
        enabled: enabled,
        enableFilter: true,
        enableSearch: true,
        requestFocusOnTap: true,
        menuHeight: 288,
        label: Text(label),
        initialSelection: selected,
        onSelected: onSelected,
        inputDecorationTheme: InputDecorationTheme(
          filled: true,
          fillColor: theme.colorScheme.surface,
          isDense: true,
          contentPadding: const EdgeInsets.symmetric(
            horizontal: 12,
            vertical: 8,
          ),
          constraints: const BoxConstraints(
            minHeight: CatalogFilterMetrics.fieldHeight,
            maxHeight: CatalogFilterMetrics.fieldHeight,
          ),
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(
              CatalogFilterMetrics.borderRadius,
            ),
            borderSide: BorderSide(color: theme.colorScheme.outlineVariant),
          ),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(
              CatalogFilterMetrics.borderRadius,
            ),
            borderSide: BorderSide(color: theme.colorScheme.outlineVariant),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(
              CatalogFilterMetrics.borderRadius,
            ),
            borderSide: BorderSide(
              color: theme.colorScheme.primary,
              width: 1.2,
            ),
          ),
        ),
        dropdownMenuEntries: options
            .map(
              (option) => DropdownMenuEntry<VehicleOption>(
                value: option,
                label: option.name,
              ),
            )
            .toList(),
      ),
    );
  }
}
