import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_submit_controller.dart';

class ListingReviewStep extends StatelessWidget {
  const ListingReviewStep({
    required this.draft,
    required this.submit,
    required this.onBack,
    required this.onSuccess,
    required this.minimumImages,
    super.key,
  });

  final ListingDraft draft;
  final ListingSubmitController submit;
  final VoidCallback onBack;
  final VoidCallback onSuccess;
  final int minimumImages;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(AppSpacing.lg),
      children: [
        Text(
          context.l10n.listingReviewTitle,
          style: Theme.of(context).textTheme.headlineSmall,
        ),
        const SizedBox(height: AppSpacing.lg),
        _row(context.l10n.catalogMake, draft.makeName ?? ''),
        _row(context.l10n.catalogModel, draft.modelName ?? ''),
        _row(context.l10n.listingYear, '${draft.year ?? ''}'),
        _row(
          context.l10n.listingPrice,
          '${draft.commercial.price} ${draft.commercial.currency.name.toUpperCase()}',
        ),
        _row(context.l10n.listingColor, draft.contact.colorName ?? ''),
        _row(context.l10n.listingMediaTitle, '${draft.media.length}'),
        if (submit.failure != null) ...[
          const SizedBox(height: AppSpacing.md),
          Text(
            context.l10n.listingSubmitError,
            style: TextStyle(color: Theme.of(context).colorScheme.error),
          ),
        ],
        const SizedBox(height: AppSpacing.xl),
        Row(
          children: [
            Expanded(
              child: OutlinedButton(
                onPressed: submit.submitting ? null : onBack,
                child: Text(context.l10n.listingBack),
              ),
            ),
            const SizedBox(width: AppSpacing.sm),
            Expanded(
              child: FilledButton(
                onPressed: submit.submitting
                    ? null
                    : () async {
                        if (await submit.submit(
                          draft,
                          minimumImages: minimumImages,
                        )) {
                          onSuccess();
                        }
                      },
                child: submit.submitting
                    ? const SizedBox.square(
                        dimension: 20,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : Text(
                        draft.listingId == null
                            ? context.l10n.listingSubmit
                            : context.l10n.listingUpdate,
                      ),
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _row(String label, String value) => Padding(
    padding: const EdgeInsets.only(bottom: AppSpacing.sm),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(child: Text(label)),
        const SizedBox(width: AppSpacing.sm),
        Expanded(child: Text(value, textAlign: TextAlign.end)),
      ],
    ),
  );
}
