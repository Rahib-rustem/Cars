import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_form_controller.dart';

class ListingVehicleDetailsFields extends StatelessWidget {
  const ListingVehicleDetailsFields({required this.controller, super.key});

  final ListingFormController controller;

  @override
  Widget build(BuildContext context) {
    final profile = controller.profile;
    final selected = controller.draft.vehicle;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _OptionField(
          label: context.l10n.listingGeneration,
          values: profile.generations,
          selectedId: selected.generationId,
          onChanged: controller.selectGeneration,
        ),
        const SizedBox(height: AppSpacing.md),
        _OptionField(
          label: context.l10n.listingBodyType,
          values: profile.categories,
          selectedId: selected.categoryId,
          onChanged: controller.selectCategory,
        ),
        const SizedBox(height: AppSpacing.md),
        _OptionField(
          label: context.l10n.listingFuelType,
          values: profile.fuelTypes,
          selectedId: selected.fuelTypeId,
          onChanged: controller.selectFuelType,
        ),
        const SizedBox(height: AppSpacing.md),
        _OptionField(
          label: context.l10n.listingGear,
          values: profile.gears,
          selectedId: selected.gearId,
          onChanged: controller.selectGear,
        ),
        const SizedBox(height: AppSpacing.md),
        _OptionField(
          label: context.l10n.listingTransmission,
          values: profile.transmissions,
          selectedId: selected.transmissionId,
          onChanged: controller.selectTransmission,
        ),
        const SizedBox(height: AppSpacing.md),
        _OptionField(
          label: context.l10n.listingModification,
          values: profile.modifications,
          selectedId: selected.modificationId,
          onChanged: controller.selectModification,
        ),
      ],
    );
  }
}

class _OptionField extends StatelessWidget {
  const _OptionField({
    required this.label,
    required this.values,
    required this.selectedId,
    required this.onChanged,
  });

  final String label;
  final List<ListingCatalogOption> values;
  final String? selectedId;
  final ValueChanged<ListingCatalogOption?> onChanged;

  @override
  Widget build(BuildContext context) {
    ListingCatalogOption? selected;
    for (final value in values) {
      if (value.id == selectedId) selected = value;
    }
    return DropdownButtonFormField<ListingCatalogOption>(
      initialValue: selected,
      isExpanded: true,
      decoration: InputDecoration(labelText: label),
      items: values
          .map(
            (value) => DropdownMenuItem(
              value: value,
              child: Text(value.name, overflow: TextOverflow.ellipsis),
            ),
          )
          .toList(),
      onChanged: values.isEmpty ? null : onChanged,
    );
  }
}
