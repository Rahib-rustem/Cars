import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';

/// Shared filter control metrics — mirrors web mobile sheet (`h-10`, `rounded-lg`).
abstract final class CatalogFilterMetrics {
  static const fieldHeight = 40.0;
  static const borderRadius = AppRadii.sm;
}

InputDecoration catalogFilterInputDecoration(
  BuildContext context, {
  required String label,
  Widget? suffixIcon,
  Widget? prefixIcon,
  bool floatLabel = false,
}) {
  final theme = Theme.of(context);
  final border = theme.colorScheme.outlineVariant;
  final primary = theme.colorScheme.primary;
  final shape = OutlineInputBorder(
    borderRadius: BorderRadius.circular(CatalogFilterMetrics.borderRadius),
  );

  return InputDecoration(
    labelText: label,
    floatingLabelBehavior: floatLabel
        ? FloatingLabelBehavior.auto
        : FloatingLabelBehavior.never,
    isDense: true,
    filled: true,
    fillColor: theme.colorScheme.surface,
    prefixIcon: prefixIcon,
    suffixIcon: suffixIcon,
    contentPadding: const EdgeInsets.symmetric(
      horizontal: AppSpacing.sm,
      vertical: AppSpacing.xs,
    ),
    constraints: const BoxConstraints(
      minHeight: CatalogFilterMetrics.fieldHeight,
      maxHeight: CatalogFilterMetrics.fieldHeight,
    ),
    border: shape.copyWith(borderSide: BorderSide(color: border)),
    enabledBorder: shape.copyWith(borderSide: BorderSide(color: border)),
    focusedBorder: shape.copyWith(
      borderSide: BorderSide(color: primary, width: 1.2),
    ),
    disabledBorder: shape.copyWith(
      borderSide: BorderSide(color: border.withValues(alpha: 0.6)),
    ),
  );
}

BoxDecoration catalogFilterGroupDecoration(
  BuildContext context, {
  required bool focused,
}) {
  final theme = Theme.of(context);
  final border = focused
      ? theme.colorScheme.primary
      : theme.colorScheme.outlineVariant;
  return BoxDecoration(
    color: theme.colorScheme.surface,
    borderRadius: BorderRadius.circular(CatalogFilterMetrics.borderRadius),
    border: Border.all(color: border, width: focused ? 1.2 : 1),
  );
}
