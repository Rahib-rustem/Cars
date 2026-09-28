import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/notification_bell.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_filter_chip_display.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_filter_trigger_button.dart';

class CatalogResultsHeader extends StatelessWidget {
  const CatalogResultsHeader({
    required this.totalItems,
    required this.filter,
    required this.onFilterTap,
    required this.showNotificationBell,
    this.leading,
    super.key,
  });

  final int totalItems;
  final CatalogFilter filter;
  final VoidCallback onFilterTap;
  final bool showNotificationBell;

  /// The hamburger menu button on the Home-tab instance of this header —
  /// null everywhere else. See CatalogScreen._menuButton.
  final Widget? leading;

  @override
  Widget build(BuildContext context) {
    final filterCount = catalogFilterChipDisplays(filter, context.l10n).length;
    final theme = Theme.of(context);

    return Padding(
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.md,
        AppSpacing.xs,
        AppSpacing.md,
        AppSpacing.xs,
      ),
      child: Row(
        children: [
          ?leading,
          Expanded(
            child: Text(
              context.l10n.catalogResultsCount(totalItems),
              style: theme.textTheme.bodyMedium?.copyWith(
                color: theme.colorScheme.onSurfaceVariant,
                fontWeight: FontWeight.w500,
              ),
              overflow: TextOverflow.ellipsis,
            ),
          ),
          if (showNotificationBell) ...[
            const NotificationBell(),
            const SizedBox(width: AppSpacing.xs),
          ],
          CatalogFilterTriggerButton(
            count: filterCount,
            onPressed: onFilterTap,
          ),
        ],
      ),
    );
  }
}
