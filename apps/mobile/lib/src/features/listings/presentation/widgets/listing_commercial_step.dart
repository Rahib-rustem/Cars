import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_commercial_details.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_form_controller.dart';

class ListingCommercialStep extends StatefulWidget {
  const ListingCommercialStep({
    required this.controller,
    required this.onBack,
    required this.onContinue,
    super.key,
  });

  final ListingFormController controller;
  final VoidCallback onBack;
  final VoidCallback onContinue;

  @override
  State<ListingCommercialStep> createState() => _ListingCommercialStepState();
}

class _ListingCommercialStepState extends State<ListingCommercialStep> {
  late final TextEditingController _price;
  late final TextEditingController _mileage;

  @override
  void initState() {
    super.initState();
    _price = TextEditingController(
      text: widget.controller.draft.commercial.price,
    );
    _mileage = TextEditingController(
      text: widget.controller.draft.commercial.mileage,
    );
  }

  @override
  void dispose() {
    _price.dispose();
    _mileage.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final details = widget.controller.draft.commercial;
    return ListView(
      padding: const EdgeInsets.all(AppSpacing.lg),
      children: [
        Text(
          context.l10n.listingCommercialTitle,
          style: Theme.of(context).textTheme.headlineSmall,
        ),
        const SizedBox(height: AppSpacing.lg),
        TextField(
          controller: _price,
          keyboardType: const TextInputType.numberWithOptions(decimal: true),
          decoration: InputDecoration(labelText: context.l10n.listingPrice),
          onChanged: (value) => _update(
            widget.controller.draft.commercial.copyWith(price: value),
          ),
        ),
        const SizedBox(height: AppSpacing.md),
        DropdownButtonFormField<ListingCurrency>(
          isExpanded: true,
          initialValue: details.currency,
          decoration: InputDecoration(labelText: context.l10n.listingCurrency),
          items: ListingCurrency.values
              .map(
                (value) => DropdownMenuItem(
                  value: value,
                  child: Text(value.name.toUpperCase()),
                ),
              )
              .toList(),
          onChanged: (value) {
            if (value != null) {
              _update(
                widget.controller.draft.commercial.copyWith(currency: value),
              );
            }
          },
        ),
        const SizedBox(height: AppSpacing.md),
        TextField(
          controller: _mileage,
          keyboardType: TextInputType.number,
          decoration: InputDecoration(labelText: context.l10n.listingMileage),
          onChanged: (value) => _update(
            widget.controller.draft.commercial.copyWith(mileage: value),
          ),
        ),
        const SizedBox(height: AppSpacing.md),
        DropdownButtonFormField<ListingMileageUnit>(
          isExpanded: true,
          initialValue: details.mileageUnit,
          decoration: InputDecoration(
            labelText: context.l10n.listingMileageUnit,
          ),
          items: ListingMileageUnit.values
              .map(
                (value) =>
                    DropdownMenuItem(value: value, child: Text(value.name)),
              )
              .toList(),
          onChanged: (value) {
            if (value != null) {
              _update(
                widget.controller.draft.commercial.copyWith(mileageUnit: value),
              );
            }
          },
        ),
        const SizedBox(height: AppSpacing.md),
        DropdownButtonFormField<ListingCondition>(
          isExpanded: true,
          initialValue: details.condition,
          decoration: InputDecoration(labelText: context.l10n.listingCondition),
          items: [
            DropdownMenuItem(
              value: ListingCondition.newVehicle,
              child: Text(context.l10n.listingConditionNew),
            ),
            DropdownMenuItem(
              value: ListingCondition.used,
              child: Text(context.l10n.listingConditionUsed),
            ),
            DropdownMenuItem(
              value: ListingCondition.certifiedPreOwned,
              child: Text(context.l10n.listingConditionCertified),
            ),
          ],
          onChanged: (value) {
            if (value != null) {
              _update(
                widget.controller.draft.commercial.copyWith(condition: value),
              );
            }
          },
        ),
        if (widget.controller.policy.orderListingRequired) ...[
          const SizedBox(height: AppSpacing.md),
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: const Icon(Icons.local_shipping_outlined),
            title: Text(context.l10n.listingOrderRequiredTitle),
            subtitle: Text(context.l10n.listingOrderRequiredDescription),
          ),
        ] else if (widget.controller.canSelectOrderListing) ...[
          const SizedBox(height: AppSpacing.md),
          SwitchListTile.adaptive(
            contentPadding: EdgeInsets.zero,
            value: details.availableByOrder,
            title: Text(context.l10n.listingAvailableByOrder),
            subtitle: Text(context.l10n.listingAvailableByOrderDescription),
            onChanged: widget.controller.setAvailableByOrder,
          ),
        ],
        const SizedBox(height: AppSpacing.xl),
        Row(
          children: [
            Expanded(
              child: OutlinedButton(
                onPressed: widget.onBack,
                child: Text(context.l10n.listingBack),
              ),
            ),
            const SizedBox(width: AppSpacing.sm),
            Expanded(
              child: FilledButton(
                onPressed: widget.controller.canContinueCommercialStep
                    ? widget.onContinue
                    : null,
                child: Text(context.l10n.listingContinue),
              ),
            ),
          ],
        ),
      ],
    );
  }

  void _update(ListingCommercialDetails value) {
    widget.controller.updateCommercial(value);
  }
}
