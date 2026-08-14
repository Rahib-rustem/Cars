import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_form_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_section_title.dart';

/// Web's "Avadanlıq" card — a multi-select checkbox chip grid, always
/// optional. Unlike [ListingOptionGrid], several chips can be selected at
/// once, so this doesn't collapse into a summary pill once answered.
class ListingEquipmentSection extends StatelessWidget {
  const ListingEquipmentSection({required this.controller, super.key});

  final ListingFormController controller;

  @override
  Widget build(BuildContext context) {
    if (controller.extras.isEmpty) return const SizedBox.shrink();
    final selected = controller.draft.disclosure.extraIds;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ListingSectionTitle(context.l10n.listingExtrasTitle),
        const SizedBox(height: AppSpacing.sm),
        Wrap(
          spacing: AppSpacing.xs,
          runSpacing: AppSpacing.xs,
          children: [
            for (final option in controller.extras)
              _EquipmentChip(
                option: option,
                selected: selected.contains(option.id),
                onTap: () => controller.toggleExtra(option.id),
              ),
          ],
        ),
      ],
    );
  }
}

class _EquipmentChip extends StatelessWidget {
  const _EquipmentChip({
    required this.option,
    required this.selected,
    required this.onTap,
  });

  final ListingCatalogOption option;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: selected ? AppColors.brandSoft : Colors.transparent,
      borderRadius: BorderRadius.circular(AppRadii.pill),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadii.pill),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(
            horizontal: AppSpacing.sm,
            vertical: AppSpacing.xs,
          ),
          decoration: BoxDecoration(
            border: Border.all(
              color: selected ? AppColors.brand : AppColors.border,
              width: selected ? 1.5 : 1,
            ),
            borderRadius: BorderRadius.circular(AppRadii.pill),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                selected ? Icons.check_circle : Icons.circle_outlined,
                size: 16,
                color: selected ? AppColors.brand : AppColors.border,
              ),
              const SizedBox(width: AppSpacing.xs),
              Flexible(
                child: Text(
                  option.name,
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: selected ? AppColors.brand : AppColors.ink,
                    fontWeight: selected ? FontWeight.w600 : FontWeight.normal,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
