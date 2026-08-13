import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';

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
  Widget build(BuildContext context) => DropdownMenu<VehicleOption>(
    key: ValueKey('${label}_${selected?.id}_${options.length}'),
    width: double.infinity,
    enabled: enabled,
    enableFilter: true,
    enableSearch: true,
    requestFocusOnTap: true,
    label: Text(label),
    initialSelection: selected,
    onSelected: onSelected,
    dropdownMenuEntries: options
        .map(
          (option) => DropdownMenuEntry<VehicleOption>(
            value: option,
            label: option.name,
          ),
        )
        .toList(),
  );
}
