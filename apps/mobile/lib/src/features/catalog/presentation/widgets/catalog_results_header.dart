import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_filter_chip_display.dart';

class CatalogResultsHeader extends StatelessWidget {
  const CatalogResultsHeader({
    required this.totalItems,
    required this.filter,
    required this.onClear,
    required this.onRemoveChip,
    super.key,
  });

  final int totalItems;
  final CatalogFilter filter;
  final VoidCallback onClear;
  final ValueChanged<CatalogFilter> onRemoveChip;

  @override
  Widget build(BuildContext context) {
    final chips = catalogFilterChipDisplays(filter, context.l10n);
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
          Text(
            context.l10n.catalogResultsCount(totalItems),
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
              color: Theme.of(context).colorScheme.onSurfaceVariant,
              fontWeight: FontWeight.w500,
            ),
          ),
          if (chips.isNotEmpty) ...[
            const SizedBox(height: AppSpacing.xs),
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
                        onDeleted: () => onRemoveChip(
                          removeCatalogFilterChip(filter, chip.key),
                        ),
                      ),
                    ),
                  ActionChip(
                    avatar: const Icon(Icons.close, size: 16),
                    label: Text(context.l10n.catalogClearFilter),
                    onPressed: onClear,
                    visualDensity: VisualDensity.compact,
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
