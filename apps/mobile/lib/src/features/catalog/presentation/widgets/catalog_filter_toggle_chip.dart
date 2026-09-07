import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_filter_field.dart';

/// Mirrors web `FilterChipToggle` — compact pill used in filter sheets.
class CatalogFilterToggleChip extends StatelessWidget {
  const CatalogFilterToggleChip({
    required this.label,
    required this.active,
    required this.onPressed,
    this.expand = true,
    this.compact = false,
    super.key,
  });

  final String label;
  final bool active;
  final VoidCallback onPressed;
  final bool expand;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final primary = theme.colorScheme.primary;
    final height = compact ? 32.0 : CatalogFilterMetrics.fieldHeight;
    final child = OutlinedButton(
      onPressed: onPressed,
      style: OutlinedButton.styleFrom(
        minimumSize: Size(0, height),
        padding: EdgeInsets.symmetric(
          horizontal: compact ? 6 : AppSpacing.xs,
          vertical: compact ? 0 : 2,
        ),
        tapTargetSize: compact ? MaterialTapTargetSize.shrinkWrap : null,
        visualDensity: compact ? VisualDensity.compact : VisualDensity.standard,
        side: BorderSide(
          color: active ? primary : theme.colorScheme.outlineVariant,
        ),
        backgroundColor: active
            ? primary.withValues(alpha: 0.08)
            : theme.colorScheme.surface,
        foregroundColor: active ? primary : theme.colorScheme.onSurface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadii.sm),
        ),
        textStyle: theme.textTheme.labelLarge?.copyWith(
          fontWeight: FontWeight.w600,
          fontSize: compact ? 11 : 12,
          height: 1.1,
        ),
      ),
      child: Text(label, maxLines: 1, overflow: TextOverflow.ellipsis),
    );
    if (!expand) return child;
    return SizedBox(width: double.infinity, child: child);
  }
}
