import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_section_title.dart';

/// A bordered, white card with a gray header strip — matches web's
/// `FormGroup` exactly (`rounded-xl border bg-white shadow-sm` outer,
/// `border-b border-gray-100 bg-gray-50` header). Used where several short
/// answered fields (fuel type, drivetrain, ...) now collapse to compact
/// pills and pack side by side: without an explicit card boundary, two
/// adjacent groups of small pills read as one blended list once nothing is
/// forcing each field onto its own row anymore. The border is what keeps
/// them visually distinct, same as web.
class ListingFormGroupCard extends StatelessWidget {
  const ListingFormGroupCard({this.title, required this.child, super.key});

  final String? title;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Container(
      decoration: BoxDecoration(
        color: colors.surface,
        borderRadius: BorderRadius.circular(AppRadii.md),
      ),
      foregroundDecoration: BoxDecoration(
        borderRadius: BorderRadius.circular(AppRadii.md),
        border: Border.all(color: colors.outlineVariant),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (title != null)
            Container(
              padding: const EdgeInsets.symmetric(
                horizontal: AppSpacing.md,
                vertical: AppSpacing.sm,
              ),
              decoration: BoxDecoration(
                color: colors.surfaceContainerLow,
                border: Border(
                  bottom: BorderSide(color: colors.outlineVariant),
                ),
              ),
              child: ListingSectionTitle(title!),
            ),
          Padding(padding: const EdgeInsets.all(AppSpacing.md), child: child),
        ],
      ),
    );
  }
}
