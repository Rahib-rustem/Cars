import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';

/// Opens the filter sheet — shared by CatalogResultsHeader (once results
/// have loaded) and catalog_screen's own loading/failure/empty-state bar,
/// same "one shared trigger, several mount points" shape as web's
/// `MobileFilterTrigger`. Bigger and primary-tinted once a filter is
/// active, with the count as its own solid colored badge instead of a
/// flat "(N)" suffix, so it actually catches the eye.
class CatalogFilterTriggerButton extends StatelessWidget {
  const CatalogFilterTriggerButton({
    required this.count,
    required this.onPressed,
    super.key,
  });

  final int count;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final active = count > 0;
    final theme = Theme.of(context);

    return OutlinedButton.icon(
      onPressed: onPressed,
      icon: Icon(
        Icons.filter_alt_outlined,
        size: 18,
        color: active ? theme.colorScheme.primary : null,
      ),
      label: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(context.l10n.catalogFilter),
          if (active) ...[
            const SizedBox(width: AppSpacing.xxs),
            Container(
              height: 20,
              constraints: const BoxConstraints(minWidth: 20),
              padding: const EdgeInsets.symmetric(horizontal: 4),
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: theme.colorScheme.primary,
                borderRadius: BorderRadius.circular(999),
              ),
              child: Text(
                '$count',
                style: theme.textTheme.labelSmall?.copyWith(
                  color: theme.colorScheme.onPrimary,
                  fontWeight: FontWeight.w700,
                  height: 1,
                ),
              ),
            ),
          ],
        ],
      ),
      style: OutlinedButton.styleFrom(
        minimumSize: const Size(0, 36),
        padding: const EdgeInsets.symmetric(horizontal: AppSpacing.sm),
        side: BorderSide(
          color: active
              ? theme.colorScheme.primary.withValues(alpha: 0.4)
              : theme.colorScheme.outlineVariant,
        ),
        backgroundColor: active
            ? theme.colorScheme.primary.withValues(alpha: 0.08)
            : null,
        foregroundColor: active
            ? theme.colorScheme.primary
            : theme.colorScheme.onSurface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadii.md),
        ),
        textStyle: theme.textTheme.labelMedium,
      ),
    );
  }
}
