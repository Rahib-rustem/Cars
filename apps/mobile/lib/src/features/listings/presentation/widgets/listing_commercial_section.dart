import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_commercial_details.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_price_assessment.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_form_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_city_picker.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_section_title.dart';

class ListingCommercialSection extends StatefulWidget {
  const ListingCommercialSection({required this.controller, super.key});

  final ListingFormController controller;

  @override
  State<ListingCommercialSection> createState() =>
      _ListingCommercialSectionState();
}

class _ListingCommercialSectionState extends State<ListingCommercialSection> {
  late final TextEditingController _price;
  late final TextEditingController _mileage;
  late final TextEditingController _bakuDelivery;

  @override
  void initState() {
    super.initState();
    _price = TextEditingController(
      text: widget.controller.draft.commercial.price,
    );
    _mileage = TextEditingController(
      text: widget.controller.draft.commercial.mileage,
    );
    _bakuDelivery = TextEditingController(
      text: widget.controller.draft.commercial.bakuDeliveryPrice,
    );
  }

  @override
  void dispose() {
    _price.dispose();
    _mileage.dispose();
    _bakuDelivery.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final details = widget.controller.draft.commercial;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ListingSectionTitle(context.l10n.listingCommercialTitle),
        const SizedBox(height: AppSpacing.sm),
        TextField(
          key: const Key('listingPriceField'),
          controller: _price,
          keyboardType: const TextInputType.numberWithOptions(decimal: true),
          decoration: InputDecoration(
            labelText: context.l10n.listingPrice,
            suffixIconConstraints: const BoxConstraints(
              minWidth: 0,
              minHeight: 0,
              maxWidth: 150,
              maxHeight: 40,
            ),
            suffixIcon: Padding(
              padding: const EdgeInsets.only(right: AppSpacing.xs),
              child: _UnitToggle(
                options: [
                  for (final value in ListingCurrency.values)
                    value.name.toUpperCase(),
                ],
                selected: details.currency.name.toUpperCase(),
                onChanged: (value) => _update(
                  widget.controller.draft.commercial.copyWith(
                    currency: ListingCurrency.values.byName(
                      value.toLowerCase(),
                    ),
                  ),
                ),
              ),
            ),
          ),
          onChanged: (value) => _update(
            widget.controller.draft.commercial.copyWith(price: value),
          ),
        ),
        const SizedBox(height: AppSpacing.md),
        TextField(
          key: const Key('listingMileageField'),
          controller: _mileage,
          keyboardType: TextInputType.number,
          decoration: InputDecoration(
            labelText: context.l10n.listingMileage,
            suffixIconConstraints: const BoxConstraints(
              minWidth: 0,
              minHeight: 0,
              maxWidth: 150,
              maxHeight: 40,
            ),
            suffixIcon: Padding(
              padding: const EdgeInsets.only(right: AppSpacing.xs),
              child: _UnitToggle(
                options: [
                  for (final value in ListingMileageUnit.values) value.name,
                ],
                selected: details.mileageUnit.name,
                onChanged: (value) => _update(
                  widget.controller.draft.commercial.copyWith(
                    mileageUnit: ListingMileageUnit.values.byName(value),
                  ),
                ),
              ),
            ),
          ),
          onChanged: (value) => _update(
            widget.controller.draft.commercial.copyWith(
              mileage: value,
              // Condition isn't a question we ask — same as web, it's
              // derived from mileage (0 → new, otherwise used) right when
              // mileage changes, not picked separately.
              condition: _deriveCondition(value),
            ),
          ),
        ),
        if (widget.controller.priceAssessment case final assessment?
            when assessment.showsWarning) ...[
          const SizedBox(height: AppSpacing.sm),
          _PriceOutlierWarning(assessment: assessment),
        ],
        // By-order cars are not in a city yet — buyers read "Xaricdən
        // gətirilir", as on web and the source (2026-11-03).
        if (!details.availableByOrder) ...[
          const SizedBox(height: AppSpacing.md),
          ListingCityPicker(controller: widget.controller),
        ],
        const SizedBox(height: AppSpacing.md),
        Text(
          context.l10n.listingBadgesTitle,
          style: Theme.of(context).textTheme.labelLarge,
        ),
        const SizedBox(height: AppSpacing.xs),
        Wrap(
          spacing: AppSpacing.xs,
          runSpacing: AppSpacing.xs,
          children: [
            _BadgeToggle(
              key: const Key('listingBarterToggle'),
              icon: Icons.swap_horiz,
              label: context.l10n.listingBarterPossible,
              value: details.barterPossible,
              onChanged: (value) => _update(
                widget.controller.draft.commercial.copyWith(
                  barterPossible: value,
                ),
              ),
            ),
            _BadgeToggle(
              key: const Key('listingCreditToggle'),
              icon: Icons.percent,
              label: context.l10n.listingCreditAvailable,
              value: details.creditAvailable,
              onChanged: (value) => _update(
                widget.controller.draft.commercial.copyWith(
                  creditAvailable: value,
                ),
              ),
            ),
          ],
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
        if (details.availableByOrder) ...[
          const SizedBox(height: AppSpacing.md),
          Text(
            context.l10n.listingCustomsTitle,
            style: Theme.of(context).textTheme.labelLarge,
          ),
          const SizedBox(height: AppSpacing.xxs),
          Text(
            context.l10n.listingCustomsHint,
            style: Theme.of(context).textTheme.bodySmall?.copyWith(
              color: Theme.of(context).colorScheme.onSurfaceVariant,
            ),
          ),
          RadioGroup<bool>(
            groupValue: details.customsIncluded,
            onChanged: (value) {
              if (value != null) widget.controller.setCustomsIncluded(value);
            },
            child: Column(
              children: [
                RadioListTile<bool>(
                  key: const Key('listingCustomsIncluded'),
                  contentPadding: EdgeInsets.zero,
                  title: Text(context.l10n.listingCustomsIncluded),
                  value: true,
                ),
                RadioListTile<bool>(
                  key: const Key('listingCustomsNotIncluded'),
                  contentPadding: EdgeInsets.zero,
                  title: Text(context.l10n.listingCustomsNotIncluded),
                  value: false,
                ),
              ],
            ),
          ),
          if (details.customsIncluded != null)
            Text(
              details.customsIncluded!
                  ? context.l10n.listingOrderPriceIncludedHint
                  : context.l10n.listingOrderPriceNotIncludedHint,
              key: const Key('listingOrderPriceHint'),
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                color: Theme.of(context).colorScheme.onSurfaceVariant,
              ),
            ),
          if (details.customsIncluded == true) ...[
            const SizedBox(height: AppSpacing.sm),
            TextField(
              key: const Key('listingBakuDeliveryField'),
              controller: _bakuDelivery,
              keyboardType: const TextInputType.numberWithOptions(
                decimal: true,
              ),
              decoration: InputDecoration(
                labelText: context.l10n.listingOrderPriceDeliveryLabel,
                errorText: details.bakuDeliveryAbovePrice
                    ? context.l10n.listingOrderPriceDeliveryAbovePrice
                    : null,
                suffixIconConstraints: const BoxConstraints(
                  minWidth: 0,
                  minHeight: 0,
                  maxWidth: 150,
                  maxHeight: 40,
                ),
                suffixIcon: Padding(
                  padding: const EdgeInsets.only(right: AppSpacing.xs),
                  child: _UnitToggle(
                    options: [
                      for (final value in ListingCurrency.values)
                        value.name.toUpperCase(),
                    ],
                    selected: details.bakuDeliveryCurrency.name.toUpperCase(),
                    onChanged: (value) =>
                        widget.controller.setBakuDeliveryCurrency(
                          ListingCurrency.values.byName(value.toLowerCase()),
                        ),
                  ),
                ),
              ),
              onChanged: widget.controller.setBakuDeliveryPrice,
            ),
            const SizedBox(height: AppSpacing.xs),
            if (details.customsFromDelivery case final customs?)
              Row(
                key: const Key('listingCustomsFromDelivery'),
                children: [
                  Expanded(child: Text(context.l10n.orderPriceCustoms)),
                  Text(
                    '≈ ${customs.round().toString().replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => ' ')} ₼',
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                ],
              )
            else if (!details.bakuDeliveryAbovePrice)
              Text(
                context.l10n.listingOrderPriceDeliveryHint,
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  color: Theme.of(context).colorScheme.onSurfaceVariant,
                ),
              ),
          ],
        ],
      ],
    );
  }

  void _update(ListingCommercialDetails value) {
    widget.controller.updateCommercial(value);
  }
}

/// One of web's "Elan nişanları" (listing tags) — a simple boolean toggle
/// chip with a leading icon (barter/credit), same visual family as the
/// other branded chips in this form.
class _BadgeToggle extends StatelessWidget {
  const _BadgeToggle({
    required this.icon,
    required this.label,
    required this.value,
    required this.onChanged,
    super.key,
  });

  final IconData icon;
  final String label;
  final bool value;
  final ValueChanged<bool> onChanged;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: value ? AppColors.brandSoft : Colors.transparent,
      borderRadius: BorderRadius.circular(AppRadii.pill),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadii.pill),
        onTap: () => onChanged(!value),
        child: Container(
          padding: const EdgeInsets.symmetric(
            horizontal: AppSpacing.sm,
            vertical: AppSpacing.xs,
          ),
          decoration: BoxDecoration(
            border: Border.all(
              color: value ? AppColors.brand : AppColors.border,
              width: value ? 1.5 : 1,
            ),
            borderRadius: BorderRadius.circular(AppRadii.pill),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                icon,
                size: 16,
                color: value ? AppColors.brand : AppColors.ink,
              ),
              const SizedBox(width: AppSpacing.xs),
              Text(
                label,
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: value ? AppColors.brand : AppColors.ink,
                  fontWeight: value ? FontWeight.w600 : FontWeight.normal,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Same rule web uses: zero mileage means new, anything else (including
/// not-yet-a-number) means used. There's no "certified pre-owned" choice
/// in this flow.
ListingCondition _deriveCondition(String mileage) => int.tryParse(mileage) == 0
    ? ListingCondition.newVehicle
    : ListingCondition.used;

/// A compact segmented toggle for a field's unit, sitting on the right edge
/// of its text input — same placement web uses for price/currency and
/// mileage/unit, just via a native suffixIcon slot instead of an overlay.
class _UnitToggle extends StatelessWidget {
  const _UnitToggle({
    required this.options,
    required this.selected,
    required this.onChanged,
  });

  final List<String> options;
  final String selected;
  final ValueChanged<String> onChanged;

  static const _innerPadding = 2.0;
  // Container merges an explicit `padding` with the border's own implicit
  // one (BoxDecoration.padding == border.dimensions for Border.all) — the
  // default border width is 1, so the Row inside actually only ever gets
  // totalWidth minus *both* of those on each side, not just _innerPadding.
  static const _borderWidth = 1.0;

  @override
  Widget build(BuildContext context) {
    // Both price/currency and mileage/unit get the exact same
    // suffixIconConstraints from their TextField, so reading the real
    // available width here (rather than assuming a fixed one) and
    // dividing it evenly by option count keeps every toggle — and so
    // every field — the same width automatically, with no risk of ever
    // asking for more than a narrow screen can actually give it (that
    // was the previous, hardcoded-width version's overflow).
    return LayoutBuilder(
      builder: (context, constraints) {
        final totalWidth = constraints.maxWidth;
        final optionWidth =
            (totalWidth - (_innerPadding + _borderWidth) * 2) / options.length;
        return Container(
          width: totalWidth,
          padding: const EdgeInsets.all(_innerPadding),
          decoration: BoxDecoration(
            color: AppColors.canvas,
            border: Border.all(color: AppColors.border),
            borderRadius: BorderRadius.circular(AppRadii.sm),
          ),
          child: Row(
            children: [
              for (final option in options)
                GestureDetector(
                  onTap: () => onChanged(option),
                  child: Container(
                    width: optionWidth,
                    alignment: Alignment.center,
                    padding: const EdgeInsets.symmetric(
                      vertical: AppSpacing.xxs,
                    ),
                    decoration: BoxDecoration(
                      color: option == selected ? AppColors.brand : null,
                      borderRadius: BorderRadius.circular(AppRadii.sm - 2),
                    ),
                    child: Text(
                      option,
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: option == selected
                            ? Colors.white
                            : AppColors.ink,
                      ),
                    ),
                  ),
                ),
            ],
          ),
        );
      },
    );
  }
}

/// Web's PriceOutlierWarning: the comparable range for a price far outside
/// it — advisory only, the listing can still be published (it goes to
/// moderation, which the text says).
class _PriceOutlierWarning extends StatelessWidget {
  const _PriceOutlierWarning({required this.assessment});

  final ListingPriceAssessment assessment;

  @override
  Widget build(BuildContext context) {
    final currency = assessment.currency!;
    return Container(
      key: const Key('listingPriceOutlierWarning'),
      padding: const EdgeInsets.all(AppSpacing.sm),
      decoration: BoxDecoration(
        color: AppColors.warning.withValues(alpha: 0.08),
        border: Border.all(color: AppColors.warning.withValues(alpha: 0.4)),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(
            Icons.warning_amber_rounded,
            color: AppColors.warning,
            size: 20,
          ),
          const SizedBox(width: AppSpacing.xs),
          Expanded(
            child: Text(
              context.l10n.listingPriceOutlierWarning(
                formatListingPriceLikeWeb(assessment.lowerBound!, currency),
                formatListingPriceLikeWeb(assessment.upperBound!, currency),
              ),
              style: Theme.of(context).textTheme.bodyMedium,
            ),
          ),
        ],
      ),
    );
  }
}
