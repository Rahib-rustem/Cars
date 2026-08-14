import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_form_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_section_title.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_option_grid.dart';

/// Web's "Bazar" card — single-select, and optional (some vehicles have no
/// market data at all, so this quietly renders nothing rather than block
/// the flow, same as the fuel/transmission fallback fix elsewhere in this
/// form).
class ListingMarketSection extends StatelessWidget {
  const ListingMarketSection({required this.controller, super.key});

  final ListingFormController controller;

  @override
  Widget build(BuildContext context) {
    if (controller.markets.isEmpty) return const SizedBox.shrink();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ListingSectionTitle(context.l10n.listingMarketTitle),
        const SizedBox(height: AppSpacing.sm),
        ListingOptionGrid(
          label: context.l10n.listingMarketTitle,
          values: controller.markets,
          selectedId: controller.draft.disclosure.marketId,
          onChanged: controller.selectMarket,
          onClear: () => controller.selectMarket(null),
        ),
      ],
    );
  }
}
