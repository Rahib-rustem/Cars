import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_filter_toggle_chip.dart';

/// A short, fixed option list (transmission, drivetrain, doors, seats — a
/// handful of choices) shown as tappable pills instead of a dropdown —
/// mirrors web's `FilterPillGroup`. Reading every choice at a glance and
/// tapping it directly is faster than opening a select just to pick one of
/// 3-5 values. Tapping the already-active pill clears it, same toggle
/// convention as every other chip in this filter sheet.
class CatalogOptionPillGroup extends StatelessWidget {
  const CatalogOptionPillGroup({
    required this.options,
    required this.selectedId,
    required this.onChanged,
    this.label,
    super.key,
  });

  final List<VehicleOption> options;
  final String? selectedId;
  final String? label;
  final ValueChanged<String?> onChanged;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        if (label != null) ...[
          Text(
            label!,
            style: theme.textTheme.labelMedium?.copyWith(
              fontWeight: FontWeight.w600,
              color: theme.colorScheme.onSurfaceVariant,
            ),
          ),
          const SizedBox(height: AppSpacing.xxs),
        ],
        Wrap(
          spacing: AppSpacing.xs,
          runSpacing: AppSpacing.xs,
          children: [
            for (final option in options)
              CatalogFilterToggleChip(
                label: option.name,
                active: option.id == selectedId,
                expand: false,
                onPressed: () =>
                    onChanged(option.id == selectedId ? null : option.id),
              ),
          ],
        ),
      ],
    );
  }
}
