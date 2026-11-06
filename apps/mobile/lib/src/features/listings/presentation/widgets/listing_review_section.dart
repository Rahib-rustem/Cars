import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/legal/domain/legal_document.dart';
import 'package:avtoline_mobile/src/features/legal/presentation/legal_providers.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_submit_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_section_title.dart';

class ListingReviewSection extends ConsumerStatefulWidget {
  const ListingReviewSection({
    this.publishDraft = false,
    required this.draft,
    required this.submit,
    required this.onSuccess,
    required this.onSubmit,
    super.key,
  });

  final bool publishDraft;
  final ListingDraft draft;
  final ListingSubmitController submit;
  final VoidCallback onSuccess;

  /// Runs the full publish sequence (login-if-needed, finish any pending
  /// media uploads, then submit) and returns an error message, or `null`
  /// on success.
  final Future<String?> Function() onSubmit;

  @override
  ConsumerState<ListingReviewSection> createState() =>
      _ListingReviewSectionState();
}

class _ListingReviewSectionState extends ConsumerState<ListingReviewSection> {
  bool _working = false;
  String? _error;

  Future<void> _handleSubmit() async {
    setState(() {
      _working = true;
      _error = null;
    });
    final error = await widget.onSubmit();
    if (!mounted) return;
    setState(() {
      _working = false;
      _error = error;
    });
    if (error == null) widget.onSuccess();
  }

  Future<void> _openLegalDocument(LegalDocument document) async {
    final language = Localizations.localeOf(context).languageCode;
    final uri = ref.read(legalDocumentLinksProvider).uriFor(document, language);
    final opened = await ref.read(legalDocumentOpenerProvider).open(uri);
    if (!mounted || opened) return;
    ScaffoldMessenger.of(
      context,
    ).showSnackBar(SnackBar(content: Text(context.l10n.legalOpenError)));
  }

  @override
  Widget build(BuildContext context) {
    final draft = widget.draft;
    final busy = _working || widget.submit.submitting;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ListingSectionTitle(context.l10n.listingReviewTitle),
        const SizedBox(height: AppSpacing.sm),
        _row(context.l10n.catalogMake, draft.makeName ?? ''),
        _row(context.l10n.catalogModel, draft.modelName ?? ''),
        _row(context.l10n.listingYear, '${draft.year ?? ''}'),
        _row(
          context.l10n.listingPrice,
          '${draft.commercial.price} ${draft.commercial.currency.name.toUpperCase()}',
        ),
        _row(context.l10n.listingColor, draft.contact.colorName ?? ''),
        _row(context.l10n.listingMediaTitle, '${draft.media.length}'),
        if (_error != null) ...[
          const SizedBox(height: AppSpacing.md),
          Text(
            _error!,
            style: TextStyle(color: Theme.of(context).colorScheme.error),
          ),
        ],
        const SizedBox(height: AppSpacing.lg),
        _AgreementText(onOpen: _openLegalDocument),
        const SizedBox(height: AppSpacing.xs),
        Text(
          context.l10n.listingModerationNotice,
          style: Theme.of(
            context,
          ).textTheme.bodySmall?.copyWith(color: AppColors.mutedInk),
        ),
        const SizedBox(height: AppSpacing.md),
        FilledButton(
          onPressed: busy ? null : _handleSubmit,
          child: busy
              ? const SizedBox.square(
                  dimension: 20,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : Text(
                  widget.publishDraft
                      ? context.l10n.listingEditPublishDraft
                      : draft.listingId == null
                      ? context.l10n.listingSubmit
                      : context.l10n.listingUpdate,
                ),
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

/// "By publishing your listing, you agree to the Terms of Service and
/// Listing Rules." — with the two document names as tappable links, same
/// disclosure web shows right above its publish button.
class _AgreementText extends StatelessWidget {
  const _AgreementText({required this.onOpen});

  final ValueChanged<LegalDocument> onOpen;

  @override
  Widget build(BuildContext context) {
    final baseStyle = Theme.of(
      context,
    ).textTheme.bodySmall?.copyWith(color: AppColors.mutedInk);
    final linkStyle = baseStyle?.copyWith(
      color: AppColors.brand,
      fontWeight: FontWeight.w600,
      decoration: TextDecoration.underline,
    );
    return Text.rich(
      TextSpan(
        style: baseStyle,
        children: [
          TextSpan(text: '${context.l10n.listingAgreementPrefix} '),
          TextSpan(
            text: context.l10n.listingAgreementTerms,
            style: linkStyle,
            recognizer: TapGestureRecognizer()
              ..onTap = () => onOpen(LegalDocument.terms),
          ),
          TextSpan(text: ' ${context.l10n.listingAgreementMiddle} '),
          TextSpan(
            text: context.l10n.listingAgreementRules,
            style: linkStyle,
            recognizer: TapGestureRecognizer()
              ..onTap = () => onOpen(LegalDocument.listingRules),
          ),
          TextSpan(text: context.l10n.listingAgreementSuffix),
        ],
      ),
    );
  }
}
