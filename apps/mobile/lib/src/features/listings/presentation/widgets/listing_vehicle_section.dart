import 'package:flutter/material.dart';

import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_value_mapper.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_selection.dart'
    show formatLiters;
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
    this.showIntroduction = true,
    this.modelKey,
    this.detailsKey,
    this.detailsBottomKey,
    super.key,
  });

  final ListingFormController controller;
  final bool showIntroduction;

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
            // Models carry no logo of their own — same standard grid shape
            // as make/body type anyway (columns, card, radius), instead of
            // falling back to a plain chip list that read as a different,
            // "however it comes" layout next to them. No icon slot either
            // (fallbackIcon: null) — repeating one generic glyph on every
            // cell was noise, not information.
            forceIconGrid: true,
            fallbackIcon: null,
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
          forceIconGrid: true,
          fallbackIcon: null,
        ),
    ];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (showIntroduction) ...[
          ListingSectionTitle(context.l10n.listingVehicleStepTitle),
          const SizedBox(height: AppSpacing.xxs),
          Text(
            context.l10n.listingVehicleStepDescription,
            style: Theme.of(
              context,
            ).textTheme.bodySmall?.copyWith(color: AppColors.mutedInk),
          ),
          const SizedBox(height: AppSpacing.sm),
        ],
        // Same bordered card treatment as the body/specs groups below —
        // matches web's own outer FormGroup around make/model/year.
        ListingFormGroupCard(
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
            'category',
            context.l10n.listingBodyType,
            profile.categories,
            selected.categoryId,
            controller.selectCategory,
          ),
          (
            'generation',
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
            'fuelType',
            context.l10n.listingFuelType,
            profile.fuelTypes,
            selected.fuelTypeId,
            controller.selectFuelType,
          ),
          (
            'gear',
            context.l10n.listingGear,
            profile.gears,
            selected.gearId,
            controller.selectGear,
          ),
          (
            'transmission',
            context.l10n.listingTransmission,
            profile.transmissions,
            selected.transmissionId,
            controller.selectTransmission,
          ),
          (
            'modification',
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
      for (final (fieldId, label, values, selectedId, select) in fields) {
        if (values.isEmpty) continue;
        if (!unlocked) break;
        chips.add(
          ListingOptionGrid(
            // Whether a field even appears here depends on this specific
            // vehicle having catalog options for it (see the values.isEmpty
            // check above) — for one model "gear" has options and sits at
            // this Wrap's index 1, for another it's skipped entirely and
            // "transmission" ends up at index 1 instead. Without a stable
            // per-field key, Flutter matched same-type siblings by list
            // position across rebuilds and handed transmission's widget
            // gear's leftover expanded/selected state (and vice versa) the
            // moment the user switched between two such vehicles — this key
            // ties each field's State to what it actually is, not to
            // whatever happens to sit at its index this render.
            key: ValueKey('vehicle-field-$fieldId'),
            label: label,
            values: values,
            selectedId: selectedId,
            onChanged: select,
            onClear: () => select(null),
          ),
        );
        unlocked = selectedId != null;
      }
      // Free-entry, not catalog-driven — available once fuel type is
      // answered, independent of whether gear/transmission have catalog
      // options for this model. Matches web's fallback engine-size/
      // horsepower inputs, minus the "smart" variant-driven auto-narrowing
      // web only offers when full generation/variant data exists.
      //
      // Hidden once a modification has actually supplied both values
      // (see ListingVehicleSelection.selectModification): the modification
      // pill's own label already reads e.g. "1.6 l / 230 a.g.", so a
      // separate, still-editable engine/hp box duplicated it and invited
      // an accidental edit on top of the real trim data web itself never
      // shows as a manual field once a modification answers it. A
      // modification with no structured spec data at all (name only)
      // leaves engineSize/horsepower exactly as they were, so this stays
      // the fallback: the boxes keep showing for manual entry.
      final modificationAnswered =
          selected.modificationId != null &&
          selected.engineSize.isNotEmpty &&
          selected.horsepower.isNotEmpty;
      if (groupTitle == context.l10n.listingVehicleGroupSpecs &&
          selected.fuelTypeId != null &&
          !modificationAnswered) {
        chips.addAll([
          // Dropdown when the global catalog offers a concrete cc list
          // (matches web: a fixed set of real values beats free text, and
          // takes less space than a full picker grid) — falls back to a
          // litres text field for the rare case the backend has none.
          if (controller.engineVolumes.isNotEmpty)
            _SpecDropdownField(
              label: context.l10n.listingEngineSizeCc,
              hint: context.l10n.listingEngineSizeSelectHint,
              value: _ccFromLiters(selected.engineSize),
              options: controller.engineVolumes,
              onChanged: (cc) => controller.updateEngineSize(
                cc == null ? '' : formatLiters(cc / 1000),
              ),
            )
          else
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
        // Only for fuel types that actually carry a battery — matches
        // web's BATTERY_FUEL_TYPES gate. Read off the canonical mapped
        // fuel type (mapListingFuelType), not the raw catalog id/name,
        // since those differ between the cascade catalog ('petrol') and
        // the no-cascade fallback list ('GASOLINE').
        final canonicalFuel = mapListingFuelType(selected.fuelTypeName);
        if (canonicalFuel == CreateCarRequestFuelTypeEnum.ELECTRIC ||
            canonicalFuel == CreateCarRequestFuelTypeEnum.PLUG_IN_HYBRID) {
          chips.add(
            _SpecTextField(
              label: context.l10n.listingBatteryCapacity,
              hint: context.l10n.listingBatteryCapacityHint,
              value: selected.batteryCapacity,
              onChanged: controller.updateBatteryCapacity,
            ),
          );
        }
      }
      // Seat count — unlike engine size/horsepower, this stays available
      // even once a modification has already set one (matches web's own
      // seats picker, shown alongside — not instead of — the
      // modification's auto-fill): the user can still confirm or override
      // it. Sourced from the profile's own valid seat counts, same as the
      // id-cascade fields, so it collapses to a pill once answered too.
      //
      // Gated on `unlocked` (every id-cascade field above it already
      // answered), not just fuelTypeId — matches web's own gate
      // (`vehicleCoreReady`, which requires generation/fuel/gear/
      // transmission/modification all done first). The profile's seat
      // counts are often resolvable from just make/model/year/generation,
      // before fuel type is even picked — without this gate, seats could
      // auto-select on its own the moment it had exactly one option,
      // showing as answered while fuel type/gear/transmission right above
      // it were still blank, reading as if the cascade had been answered
      // out of order.
      if (groupTitle == context.l10n.listingVehicleGroupSpecs &&
          unlocked &&
          controller.profile.seats.isNotEmpty) {
        chips.add(
          ListingOptionGrid(
            key: const ValueKey('vehicle-field-seats'),
            label: context.l10n.listingSeats,
            values: [
              for (final count in controller.profile.seats)
                ListingCatalogOption(id: '$count', name: '$count'),
            ],
            selectedId: selected.seats.isEmpty ? null : selected.seats,
            onChanged: controller.selectSeats,
            onClear: () => controller.selectSeats(null),
          ),
        );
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

/// Litres, as typed (e.g. "1.6") → cc — inverse of [formatLiters], used to
/// line the free-entry engine-size value up against the dropdown's cc-keyed
/// options so the picked value shows as selected (matches web's
/// `litersToCc`).
int? _ccFromLiters(String liters) {
  final parsed = double.tryParse(liters.trim().replaceAll(',', '.'));
  if (parsed == null || parsed <= 0) return null;
  return (parsed * 1000).round();
}

class _SpecDropdownField extends StatelessWidget {
  const _SpecDropdownField({
    required this.label,
    required this.hint,
    required this.value,
    required this.options,
    required this.onChanged,
  });

  final String label;
  final String hint;
  final int? value;
  final List<int> options;
  final ValueChanged<int?> onChanged;

  @override
  Widget build(BuildContext context) => SizedBox(
    width: 160,
    child: DropdownButtonFormField<int>(
      key: ValueKey('spec-dropdown-$label-${options.length}'),
      // Null when engineSize doesn't match any option (e.g. a value a
      // modification auto-filled before the user ever opened this
      // dropdown) — shows unselected rather than crashing on an orphaned
      // value, same spirit as web comparing by cc instead of litres.
      initialValue: options.contains(value) ? value : null,
      isExpanded: true,
      decoration: InputDecoration(labelText: label, hintText: hint),
      items: [
        for (final cc in options)
          DropdownMenuItem(value: cc, child: Text('$cc')),
      ],
      onChanged: onChanged,
    ),
  );
}

class _SpecTextField extends StatefulWidget {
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
  State<_SpecTextField> createState() => _SpecTextFieldState();
}

class _SpecTextFieldState extends State<_SpecTextField> {
  // A controller, not TextFormField's initialValue — initialValue is only
  // ever applied on the very first build of this Element, so a later
  // external change to widget.value (e.g. the cascade reconciliation that
  // runs on every subsequent field pick — see ListingFormController._
  // reconcile) silently stopped showing on screen: the box kept whatever
  // it displayed at first mount even after the real stored value changed
  // out from under it, so typing something and then answering the next
  // field made it impossible to tell whether this field was still set.
  late final _controller = TextEditingController(text: widget.value);

  @override
  void didUpdateWidget(covariant _SpecTextField oldWidget) {
    super.didUpdateWidget(oldWidget);
    // Only sync in from the outside when it actually diverges from what's
    // on screen — an unconditional `_controller.text = widget.value` on
    // every rebuild would fight the user's own typing (every keystroke
    // round-trips through onChanged -> widget.value -> here) and reset
    // their cursor to the end of the field.
    if (widget.value != oldWidget.value && widget.value != _controller.text) {
      _controller.text = widget.value;
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => SizedBox(
    width: 160,
    child: TextFormField(
      key: ValueKey('spec-field-${widget.label}'),
      controller: _controller,
      onChanged: widget.onChanged,
      keyboardType: const TextInputType.numberWithOptions(decimal: true),
      decoration: InputDecoration(
        labelText: widget.label,
        hintText: widget.hint,
      ),
    ),
  );
}
