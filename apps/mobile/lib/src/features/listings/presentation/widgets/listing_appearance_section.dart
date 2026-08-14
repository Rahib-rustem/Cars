import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_form_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_option_grid.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_section_title.dart';

/// Web's "Görünüş" card — just the color picker, its own section between
/// the vehicle specs and the market/equipment/condition cards.
class ListingAppearanceSection extends StatelessWidget {
  const ListingAppearanceSection({required this.controller, super.key});

  final ListingFormController controller;

  @override
  Widget build(BuildContext context) {
    final contact = controller.draft.contact;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ListingSectionTitle(context.l10n.listingAppearanceTitle),
        const SizedBox(height: AppSpacing.sm),
        ListingOptionGrid(
          label: context.l10n.listingColor,
          values: controller.colors,
          selectedId: contact.colorId,
          onChanged: controller.selectColor,
          onClear: () => controller.selectColor(null),
        ),
      ],
    );
  }
}
