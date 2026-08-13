import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';

class CatalogResultsHeader extends StatelessWidget {
  const CatalogResultsHeader({
    required this.totalItems,
    required this.filter,
    required this.onFilter,
    required this.onClear,
    super.key,
  });

  final int totalItems;
  final CatalogFilter filter;
  final VoidCallback onFilter;
  final VoidCallback onClear;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.fromLTRB(
      AppSpacing.md,
      AppSpacing.sm,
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
              ),
            ),
            Badge(
              isLabelVisible: filter.activeCount > 0,
              label: Text('${filter.activeCount}'),
              child: OutlinedButton.icon(
                onPressed: onFilter,
                icon: const Icon(Icons.tune, size: 18),
                label: Text(context.l10n.catalogFilter),
              ),
            ),
          ],
        ),
        if (!filter.isEmpty) ...[
          const SizedBox(height: AppSpacing.xs),
          SizedBox(
            height: 36,
            child: ListView(
              scrollDirection: Axis.horizontal,
              children: [
                for (final value in filter.activeValues)
                  Padding(
                    padding: const EdgeInsets.only(right: AppSpacing.xs),
                    child: Chip(
                      label: Text(value),
                      visualDensity: VisualDensity.compact,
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
