import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_form_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_vehicle_details_fields.dart';

class ListingVehicleStep extends StatelessWidget {
  const ListingVehicleStep({
    required this.controller,
    required this.onContinue,
    super.key,
  });

  final ListingFormController controller;
  final VoidCallback onContinue;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(AppSpacing.lg),
      children: [
        Text(
          context.l10n.listingVehicleStepTitle,
          style: Theme.of(context).textTheme.headlineSmall,
        ),
        const SizedBox(height: AppSpacing.xs),
        Text(context.l10n.listingVehicleStepDescription),
        const SizedBox(height: AppSpacing.lg),
        _CatalogDropdown(
          label: context.l10n.catalogMake,
          value: _selected(controller.makes, controller.draft.makeId),
          values: controller.makes,
          loading: controller.loadingMakes,
          onChanged: controller.selectMake,
        ),
        const SizedBox(height: AppSpacing.md),
        _CatalogDropdown(
          label: context.l10n.catalogModel,
          value: _selected(controller.models, controller.draft.modelId),
          values: controller.models,
          loading: controller.loadingModels,
          enabled: controller.draft.makeId != null,
          onChanged: controller.selectModel,
        ),
        const SizedBox(height: AppSpacing.md),
        DropdownButtonFormField<int>(
          initialValue: controller.draft.year,
          decoration: InputDecoration(labelText: context.l10n.listingYear),
          items: [
            for (
              var year = DateTime.now().year + 1;
              year >= ListingFormController.minimumYear;
              year--
            )
              DropdownMenuItem(value: year, child: Text('$year')),
          ],
          onChanged: controller.selectYear,
        ),
        if (controller.draft.modelId != null) ...[
          const SizedBox(height: AppSpacing.lg),
          if (controller.loadingProfile)
            const Center(child: CircularProgressIndicator())
          else
            ListingVehicleDetailsFields(controller: controller),
        ],
        if (controller.failure != null) ...[
          const SizedBox(height: AppSpacing.md),
          Text(
            context.l10n.catalogFilterOptionsError,
            style: TextStyle(color: Theme.of(context).colorScheme.error),
          ),
        ],
        const SizedBox(height: AppSpacing.xl),
        FilledButton(
          onPressed: controller.canContinueVehicleStep ? onContinue : null,
          child: Text(context.l10n.listingContinue),
        ),
      ],
    );
  }

  static ListingCatalogOption? _selected(
    List<ListingCatalogOption> values,
    String? id,
  ) {
    for (final value in values) {
      if (value.id == id) return value;
    }
    return null;
  }
}

class _CatalogDropdown extends StatelessWidget {
  const _CatalogDropdown({
    required this.label,
    required this.value,
    required this.values,
    required this.loading,
    required this.onChanged,
    this.enabled = true,
  });

  final String label;
  final ListingCatalogOption? value;
  final List<ListingCatalogOption> values;
  final bool loading;
  final bool enabled;
  final ValueChanged<ListingCatalogOption?> onChanged;

  @override
  Widget build(BuildContext context) {
    return DropdownButtonFormField<ListingCatalogOption>(
      initialValue: value,
      isExpanded: true,
      decoration: InputDecoration(
        labelText: label,
        suffixIcon: loading
            ? const Padding(
                padding: EdgeInsets.all(AppSpacing.md),
                child: SizedBox.square(
                  dimension: 18,
                  child: CircularProgressIndicator(strokeWidth: 2),
                ),
              )
            : null,
      ),
      items: values
          .map(
            (option) => DropdownMenuItem(
              value: option,
              child: Text(option.name, overflow: TextOverflow.ellipsis),
            ),
          )
          .toList(),
      onChanged: enabled && !loading ? onChanged : null,
    );
  }
}
