import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_form_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_section_title.dart';

/// Web's "Avtomobilin vəziyyəti" card — three independent disclosure
/// toggles plus an optional VIN field, always the last vehicle-facts card
/// before media.
class ListingConditionSection extends StatefulWidget {
  const ListingConditionSection({required this.controller, super.key});

  final ListingFormController controller;

  @override
  State<ListingConditionSection> createState() =>
      _ListingConditionSectionState();
}

class _ListingConditionSectionState extends State<ListingConditionSection> {
  late final TextEditingController _vin;

  @override
  void initState() {
    super.initState();
    _vin = TextEditingController(text: widget.controller.draft.disclosure.vin);
  }

  @override
  void dispose() {
    _vin.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final disclosure = widget.controller.draft.disclosure;
    final vinValid = disclosure.isVinValid;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ListingSectionTitle(context.l10n.listingConditionTitle),
        const SizedBox(height: AppSpacing.sm),
        _ConditionTile(
          key: const Key('listingHasHitTile'),
          title: context.l10n.listingConditionHasHit,
          hint: context.l10n.listingConditionHasHitHint,
          value: disclosure.hasHit,
          onChanged: widget.controller.setHasHit,
        ),
        const SizedBox(height: AppSpacing.sm),
        _ConditionTile(
          key: const Key('listingPaintedTile'),
          title: context.l10n.listingConditionPainted,
          hint: context.l10n.listingConditionPaintedHint,
          value: disclosure.painted,
          onChanged: widget.controller.setPainted,
        ),
        const SizedBox(height: AppSpacing.sm),
        _ConditionTile(
          key: const Key('listingForPartsTile'),
          title: context.l10n.listingConditionForParts,
          hint: context.l10n.listingConditionForPartsHint,
          value: disclosure.forParts,
          onChanged: widget.controller.setForParts,
        ),
        const SizedBox(height: AppSpacing.md),
        TextField(
          key: const Key('listingVinField'),
          controller: _vin,
          textCapitalization: TextCapitalization.characters,
          decoration: InputDecoration(
            labelText: context.l10n.listingVin,
            errorText: vinValid ? null : context.l10n.listingVinInvalid,
          ),
          onChanged: (value) =>
              widget.controller.setVin(value.trim().toUpperCase()),
        ),
        const SizedBox(height: AppSpacing.xs),
        Align(
          alignment: Alignment.centerLeft,
          child: TextButton(
            onPressed: () => _showVinHelp(context),
            child: Text(context.l10n.listingVinWhereToFind),
          ),
        ),
      ],
    );
  }

  void _showVinHelp(BuildContext context) {
    showDialog<void>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(context.l10n.listingVinWhereToFind),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(context.l10n.listingVinHelpOld),
            const SizedBox(height: AppSpacing.sm),
            Text(context.l10n.listingVinHelpNew),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(),
            child: Text(MaterialLocalizations.of(context).okButtonLabel),
          ),
        ],
      ),
    );
  }
}

class _ConditionTile extends StatelessWidget {
  const _ConditionTile({
    required this.title,
    required this.hint,
    required this.value,
    required this.onChanged,
    super.key,
  });

  final String title;
  final String hint;
  final bool value;
  final ValueChanged<bool> onChanged;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: value ? AppColors.brandSoft : Colors.transparent,
      borderRadius: BorderRadius.circular(AppRadii.md),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadii.md),
        onTap: () => onChanged(!value),
        child: Container(
          padding: const EdgeInsets.all(AppSpacing.sm),
          decoration: BoxDecoration(
            border: Border.all(
              color: value ? AppColors.brand : AppColors.border,
              width: value ? 1.5 : 1,
            ),
            borderRadius: BorderRadius.circular(AppRadii.md),
          ),
          child: Row(
            children: [
              Icon(
                value ? Icons.check_box : Icons.check_box_outline_blank,
                color: value ? AppColors.brand : AppColors.border,
              ),
              const SizedBox(width: AppSpacing.sm),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    Text(hint, style: Theme.of(context).textTheme.bodySmall),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
