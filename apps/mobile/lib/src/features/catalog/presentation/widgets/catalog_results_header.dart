import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/notification_bell.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_filter_chip_display.dart';

class CatalogResultsHeader extends StatelessWidget {
  const CatalogResultsHeader({
    required this.totalItems,
    required this.filter,
    required this.onClear,
    required this.onRemoveChip,
    required this.onFilterTap,
    required this.showNotificationBell,
    super.key,
  });

  final int totalItems;
  final CatalogFilter filter;
  final VoidCallback onClear;
  final ValueChanged<CatalogFilter> onRemoveChip;
  final VoidCallback onFilterTap;
  final bool showNotificationBell;

  @override
  Widget build(BuildContext context) {
    final chips = catalogFilterChipDisplays(filter, context.l10n);
    final primary = Theme.of(context).colorScheme.primary;
    final filterCount = chips.length;
    final filterLabel = filterCount > 0
        ? '${context.l10n.catalogFilter} ($filterCount)'
        : context.l10n.catalogFilter;
    return Padding(
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.md,
        AppSpacing.xs,
        AppSpacing.md,
        AppSpacing.xs,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  context.l10n.catalogResultsCount(totalItems),
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: Theme.of(context).colorScheme.onSurfaceVariant,
                    fontWeight: FontWeight.w500,
                  ),
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              if (showNotificationBell) ...[
                const NotificationBell(),
                const SizedBox(width: AppSpacing.xs),
              ],
              OutlinedButton.icon(
                onPressed: onFilterTap,
                // filter_alt is the funnel glyph — mirrors web's FilterIcon
                // (lucide "filter"); Icons.tune is a slider/equalizer glyph,
                // a visibly different icon for the same control.
                icon: const Icon(Icons.filter_alt_outlined, size: 14),
                label: Text(filterLabel),
                style: OutlinedButton.styleFrom(
                  minimumSize: const Size(0, 28),
                  padding: const EdgeInsets.symmetric(
                    horizontal: AppSpacing.xs,
                  ),
                  visualDensity: VisualDensity.compact,
                  side: BorderSide(
                    color: Theme.of(context).colorScheme.outlineVariant,
                  ),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(AppRadii.sm),
                  ),
                  textStyle: Theme.of(context).textTheme.labelSmall,
                ),
              ),
            ],
          ),
          if (chips.isNotEmpty) ...[
            const SizedBox(height: AppSpacing.xs),
            // Mirrors web's ActiveFilterChips — primary-tinted rounded pills
            // with a trailing plain-text "clear all" link (not a bordered
            // chip), same tint convention as CatalogFilterToggleChip's
            // active state.
            SizedBox(
              height: 40,
              child: ListView(
                scrollDirection: Axis.horizontal,
                children: [
                  for (final chip in chips)
                    Padding(
                      padding: const EdgeInsets.only(right: AppSpacing.xs),
                      child: InputChip(
                        label: Text(chip.label),
                        visualDensity: VisualDensity.compact,
                        backgroundColor: primary.withValues(alpha: 0.08),
                        side: BorderSide(
                          color: primary.withValues(alpha: 0.35),
                        ),
                        shape: const StadiumBorder(),
                        labelStyle: TextStyle(color: primary),
                        deleteIconColor: primary,
                        onDeleted: () => onRemoveChip(
                          removeCatalogFilterChip(filter, chip.key),
                        ),
                      ),
                    ),
                  Center(
                    child: TextButton(
                      onPressed: onClear,
                      style: TextButton.styleFrom(
                        visualDensity: VisualDensity.compact,
                        foregroundColor: Theme.of(
                          context,
                        ).colorScheme.onSurfaceVariant,
                      ),
                      child: Text(context.l10n.catalogFilterClearAll),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }
}
