import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_form_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_form_group_card.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_option_grid.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_section_title.dart';

/// Vehicle make/model/year/specs, always visible from the top of the form.
/// Each block reveals the next one as soon as it has an answer — there is
/// no separate "step" for this, matching the web app's single-page flow.
class ListingVehicleSection extends StatelessWidget {
  const ListingVehicleSection({
    required this.controller,
    this.modelKey,
    this.detailsKey,
    this.detailsBottomKey,
    super.key,
  });

  final ListingFormController controller;

  /// Anchors used by the screen to auto-scroll once these blocks appear.
  final Key? modelKey;
  final Key? detailsKey;

  /// Marks the current bottom of the vehicle-detail fields — the screen
  /// re-scrolls here every time a new field in the cascade (body type,
  /// generation, fuel, ...) auto-fills, since that block keeps growing
  /// well after [detailsKey] alone would have already been scrolled to.
  final Key? detailsBottomKey;

  @override
  Widget build(BuildContext context) {
    final draft = controller.draft;
    final coreFields = <Widget>[
      ListingOptionGrid(
        label: context.l10n.catalogMake,
        values: controller.makeSearchActive
            ? controller.makes
            : controller.popularMakes,
        selectedId: draft.makeId,
        loading: controller.loadingMakes,
        onChanged: controller.selectMake,
        onClear: () => controller.selectMake(null),
        onSearchChanged: controller.searchMakes,
        otherValues: controller.otherMakes,
        otherLabel: context.l10n.catalogAllOtherMakes,
        showOther: controller.allMakesRevealed,
        onShowOther: controller.revealAllMakes,
      ),
      if (draft.makeId != null)
        KeyedSubtree(
          key: modelKey,
          child: ListingOptionGrid(
            label: context.l10n.catalogModel,
            values: controller.modelSearchActive
                ? controller.models
                : controller.visibleModels,
            selectedId: draft.modelId,
            loading: controller.loadingModels,
            onChanged: controller.selectModel,
            onClear: () => controller.selectModel(null),
            onSearchChanged: controller.setModelQuery,
            otherValues: controller.otherModels,
            otherLabel: context.l10n.catalogAllModels,
            showOther: controller.allModelsRevealed,
            onShowOther: controller.revealAllModels,
          ),
        ),
      if (draft.modelId != null)
        ListingOptionGrid(
          label: context.l10n.listingYear,
          values: _yearOptions(controller),
          loading: controller.loadingProfile,
          selectedId: draft.year?.toString(),
          onChanged: (option) => controller.selectYear(int.parse(option.id)),
          onClear: () => controller.selectYear(null),
        ),
    ];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ListingSectionTitle(context.l10n.listingVehicleStepTitle),
        const SizedBox(height: AppSpacing.xxs),
        Text(
          context.l10n.listingVehicleStepDescription,
          style: Theme.of(
            context,
          ).textTheme.bodySmall?.copyWith(color: AppColors.mutedInk),
        ),
        const SizedBox(height: AppSpacing.sm),
        // Same bordered card treatment as the body/specs groups below —
        // matches web's own outer FormGroup around make/model/year.
        ListingFormGroupCard(
          title: context.l10n.listingVehicleGroupCore,
          // A Wrap, not a Column: an already-answered field (make: BMW) is
          // a compact pill that can sit right next to the next one instead
          // of claiming a full line of its own — only a field still being
          // picked (a real chip/card grid) takes the full row.
          child: Wrap(
            spacing: AppSpacing.sm,
            runSpacing: AppSpacing.sm,
            children: coreFields,
          ),
        ),
        if (draft.year != null) ...[
          const SizedBox(height: AppSpacing.lg),
          // Smooths the loading-spinner → fields swap, and every later
          // field group popping into view as the cascade auto-picks
          // generation/fuel/gear/etc. — without this the whole block's
          // height snaps instantly on every step, reading as a flicker.
          //
          // The spinner itself only shows for a genuine first load
          // (nothing fetched yet for this model). An auto-selected field
          // (body type, generation, ...) re-fetches a *filtered* profile
          // for what it just picked, but the fields already on screen
          // stay put and simply update in place once the new profile
          // lands — hiding them behind a spinner for that round trip is
          // what was reading as the panel "reloading" or blinking on
          // every cascade step.
          AnimatedSize(
            duration: const Duration(milliseconds: 320),
            curve: Curves.easeOutCubic,
            alignment: Alignment.topCenter,
            child: controller.loadingProfile && controller.profile.isEmpty
                ? const Center(child: CircularProgressIndicator())
                : KeyedSubtree(
                    key: detailsKey,
                    child: _VehicleDetailFields(controller: controller),
                  ),
          ),
          // Zero-size — purely a scroll target for detailsBottomKey, not
          // part of the visible layout.
          SizedBox.shrink(key: detailsBottomKey),
        ],
        if (controller.failure != null) ...[
          const SizedBox(height: AppSpacing.md),
          Text(
            context.l10n.catalogFilterOptionsError,
            style: TextStyle(color: Theme.of(context).colorScheme.error),
          ),
        ],
      ],
    );
  }
}

/// The years this specific make/model was actually produced in, sourced
/// from the same profile call as generation/fuel/etc. — same as web,
/// which scopes the year picker per model instead of offering the full
/// 1900-onward range regardless of what's being listed. Falls back to
/// the full range only if the backend genuinely has no year data for
/// this vehicle, so the field never becomes unanswerable.
List<ListingCatalogOption> _yearOptions(ListingFormController controller) {
  final modelYears = controller.profile.years;
  if (modelYears.isNotEmpty) {
    return [
      for (final year in modelYears)
        ListingCatalogOption(id: '$year', name: '$year'),
    ];
  }
  return [
    for (
      var year = DateTime.now().year + 1;
      year >= ListingFormController.minimumYear;
      year--
    )
      ListingCatalogOption(id: '$year', name: '$year'),
  ];
}

/// Reveals body type → generation → fuel → gear (drivetrain) →
/// transmission → modification one at a time, skipping any field the
/// model has no options for — matches web's field order exactly, and
/// [ListingVehicleSelection]'s select* cascade resets in this same
/// sequence. Grouped into web's two cards — "Ban növü və nəsil" for
/// body/generation, "Xüsusiyyətlər" for the rest — each with its own
/// title, rather than one flat unlabeled list.
class _VehicleDetailFields extends StatelessWidget {
  const _VehicleDetailFields({required this.controller});

  final ListingFormController controller;

  @override
  Widget build(BuildContext context) {
    final profile = controller.profile;
    final selected = controller.draft.vehicle;
    final groups = [
      (
        context.l10n.listingVehicleGroupBody,
        [
          (
            context.l10n.listingBodyType,
            profile.categories,
            selected.categoryId,
            controller.selectCategory,
          ),
          (
            context.l10n.listingGeneration,
            profile.generations,
            selected.generationId,
            controller.selectGeneration,
          ),
        ],
      ),
      (
        context.l10n.listingVehicleGroupSpecs,
        [
          (
            context.l10n.listingFuelType,
            profile.fuelTypes,
            selected.fuelTypeId,
            controller.selectFuelType,
          ),
          (
            context.l10n.listingGear,
            profile.gears,
            selected.gearId,
            controller.selectGear,
          ),
          (
            context.l10n.listingTransmission,
            profile.transmissions,
            selected.transmissionId,
            controller.selectTransmission,
          ),
          (
            context.l10n.listingModification,
            profile.modifications,
            selected.modificationId,
            controller.selectModification,
          ),
        ],
      ),
    ];

    final sections = <Widget>[];
    var unlocked = true;
    for (final (groupTitle, fields) in groups) {
      // Wrap's own spacing/runSpacing already puts a gap between every
      // chip — no manual spacer item needed between them the way one was
      // when every field forced itself onto its own row regardless.
      final chips = <Widget>[];
      for (final (label, values, selectedId, select) in fields) {
        if (values.isEmpty) continue;
        if (!unlocked) break;
        chips.add(
          ListingOptionGrid(
            label: label,
            values: values,
            selectedId: selectedId,
            onChanged: select,
            onClear: () => select(null),
          ),
        );
        unlocked = selectedId != null;
      }
      // Free-entry, not catalog-driven — always available once fuel type is
      // answered, independent of whether gear/transmission/modification have
      // catalog options for this model. Matches web's fallback engine-size/
      // horsepower inputs, minus the "smart" variant-driven auto-narrowing
      // web only offers when full generation/variant data exists.
      if (groupTitle == context.l10n.listingVehicleGroupSpecs &&
          selected.fuelTypeId != null) {
        chips.addAll([
          _SpecTextField(
            label: context.l10n.listingEngineSize,
            hint: context.l10n.listingEngineSizeHint,
            value: selected.engineSize,
            onChanged: controller.updateEngineSize,
          ),
          _SpecTextField(
            label: context.l10n.listingHorsepower,
            hint: context.l10n.listingHorsepowerHint,
            value: selected.horsepower,
            onChanged: controller.updateHorsepower,
          ),
        ]);
      }
      if (chips.isEmpty) continue;
      if (sections.isNotEmpty) {
        sections.add(const SizedBox(height: AppSpacing.lg));
      }
      // Web's FormGroup card — every answered field in here now collapses
      // to a compact pill and packs side by side with the others (see
      // ListingOptionGrid), so this group needs an explicit boundary or
      // it visually blends into the next group's pills right below it.
      sections.add(
        ListingFormGroupCard(
          title: groupTitle,
          child: AnimatedSize(
            duration: const Duration(milliseconds: 320),
            curve: Curves.easeOutCubic,
            alignment: Alignment.topCenter,
            child: Wrap(
              spacing: AppSpacing.sm,
              runSpacing: AppSpacing.sm,
              children: chips,
            ),
          ),
        ),
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: sections,
    );
  }
}

class _SpecTextField extends StatelessWidget {
  const _SpecTextField({
    required this.label,
    required this.hint,
    required this.value,
    required this.onChanged,
  });

  final String label;
  final String hint;
  final String value;
  final ValueChanged<String> onChanged;

  @override
  Widget build(BuildContext context) => SizedBox(
    width: 160,
    child: TextFormField(
      key: ValueKey('spec-field-$label'),
      initialValue: value,
      onChanged: onChanged,
      keyboardType: const TextInputType.numberWithOptions(decimal: true),
      decoration: InputDecoration(labelText: label, hintText: hint),
    ),
  );
}
