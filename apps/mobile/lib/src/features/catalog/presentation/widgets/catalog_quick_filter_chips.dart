import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_config.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_filter_toggle_chip.dart';

/// Fast toggles shared with web `QuickFilterChips` — condition, availability, credit, barter.
class CatalogQuickFilterChips extends StatelessWidget {
  const CatalogQuickFilterChips({
    required this.condition,
    required this.availableByOrder,
    required this.creditAvailable,
    required this.barterPossible,
    required this.onConditionChanged,
    required this.onAvailabilityChanged,
    required this.onCreditChanged,
    required this.onBarterChanged,
    this.config = const CatalogConfig.fallback(),
    this.spread = false,
    this.compact = false,
    super.key,
  });

  final String? condition;
  final bool? availableByOrder;
  final bool creditAvailable;
  final bool barterPossible;
  final ValueChanged<String?> onConditionChanged;
  final ValueChanged<bool?> onAvailabilityChanged;
  final ValueChanged<bool> onCreditChanged;
  final ValueChanged<bool> onBarterChanged;
  final CatalogConfig config;
  final bool spread;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;

    final conditionChips = <CatalogFilterToggleChip>[
      CatalogFilterToggleChip(
        label: l10n.catalogConditionNew,
        active: condition == 'NEW',
        compact: compact,
        onPressed: () => onConditionChanged(condition == 'NEW' ? null : 'NEW'),
        expand: spread,
      ),
      CatalogFilterToggleChip(
        label: l10n.catalogConditionUsed,
        active: condition == 'USED',
        compact: compact,
        onPressed: () =>
            onConditionChanged(condition == 'USED' ? null : 'USED'),
        expand: spread,
      ),
    ];
    final availabilityChips = config.effectiveOrderListingsEnabled
        ? <CatalogFilterToggleChip>[
            CatalogFilterToggleChip(
              label: l10n.catalogAvailabilityInStock,
              active: availableByOrder == false,
              compact: compact,
              onPressed: () => onAvailabilityChanged(
                availableByOrder == false ? null : false,
              ),
              expand: spread,
            ),
            CatalogFilterToggleChip(
              label: l10n.catalogAvailabilityByOrder,
              active: availableByOrder == true,
              compact: compact,
              onPressed: () =>
                  onAvailabilityChanged(availableByOrder == true ? null : true),
              expand: spread,
            ),
          ]
        : const <CatalogFilterToggleChip>[];
    final financingChips = <CatalogFilterToggleChip>[
      CatalogFilterToggleChip(
        label: l10n.catalogFilterCredit,
        active: creditAvailable,
        compact: compact,
        onPressed: () => onCreditChanged(!creditAvailable),
        expand: spread,
      ),
      CatalogFilterToggleChip(
        label: l10n.catalogFilterBarter,
        active: barterPossible,
        compact: compact,
        onPressed: () => onBarterChanged(!barterPossible),
        expand: spread,
      ),
    ];

    Widget group(List<CatalogFilterToggleChip> chips) {
      if (!spread) {
        return Wrap(
          spacing: AppSpacing.xxs + 2,
          runSpacing: AppSpacing.xxs + 2,
          children: chips,
        );
      }
      return GridView.count(
        crossAxisCount: 2,
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        crossAxisSpacing: AppSpacing.xxs,
        mainAxisSpacing: AppSpacing.xxs,
        childAspectRatio: compact ? 3.9 : 2.8,
        children: chips,
      );
    }

    // Three separate groups, not one flat row of six — condition,
    // availability and financing are different filter dimensions, same
    // split as web's QuickFilterChips.
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        group(conditionChips),
        if (availabilityChips.isNotEmpty) ...[
          const SizedBox(height: AppSpacing.xs),
          group(availabilityChips),
        ],
        const SizedBox(height: AppSpacing.xs),
        group(financingChips),
      ],
    );
  }
}
