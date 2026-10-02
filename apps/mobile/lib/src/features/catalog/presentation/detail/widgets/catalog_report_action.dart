import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/otp/widgets/otp_flow_body.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/listing_report_reason.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_providers.dart';

/// Quiet trailing action ("Elanı şikayət et") — tap opens the report sheet
/// straight to the message form, mirroring web's ReportListingModal: sign-in
/// is only asked for after the user has written their message and pressed
/// submit, not up front, and it happens inline in the same sheet (via
/// [OtpFlowBody]) instead of navigating away from it.
class CatalogReportAction extends ConsumerStatefulWidget {
  const CatalogReportAction({required this.listingId, super.key});

  final int listingId;

  @override
  ConsumerState<CatalogReportAction> createState() =>
      _CatalogReportActionState();
}

class _CatalogReportActionState extends ConsumerState<CatalogReportAction> {
  bool _reported = false;

  @override
  void initState() {
    super.initState();
    if (ref.read(sessionControllerProvider).status ==
        SessionStatus.authenticated) {
      unawaited(_loadReportedState());
    }
  }

  Future<void> _loadReportedState() async {
    final result = await ref
        .read(catalogRepositoryProvider)
        .hasReportedListing(widget.listingId);
    if (!mounted) return;
    if (result case Success(value: final reported)) {
      setState(() => _reported = reported);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_reported) {
      // Same "Elanı şikayət et" label stays in place — only the flag turns solid red
      // (Icons.flag, not the outline) and the row goes inert (no onPressed). The
      // "already reported" copy is a long-press tooltip, not permanent extra text.
      return Padding(
        padding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.xs,
          vertical: AppSpacing.xxs,
        ),
        child: Tooltip(
          message: context.l10n.detailReportAlreadyReported,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.flag, size: 15, color: AppColors.danger),
              const SizedBox(width: AppSpacing.xxs),
              Text(
                context.l10n.detailReportAction,
                style: Theme.of(context).textTheme.labelMedium,
              ),
            ],
          ),
        ),
      );
    }

    return TextButton.icon(
      onPressed: () => _open(context),
      style: TextButton.styleFrom(
        foregroundColor: Theme.of(context).colorScheme.onSurfaceVariant,
        visualDensity: VisualDensity.compact,
        padding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.xs,
          vertical: AppSpacing.xxs,
        ),
      ),
      icon: const Icon(Icons.flag_outlined, size: 15),
      label: Text(
        context.l10n.detailReportAction,
        style: Theme.of(context).textTheme.labelMedium,
      ),
    );
  }

  Future<void> _open(BuildContext context) async {
    final reported = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (_) => _ReportListingSheet(listingId: widget.listingId),
    );
    if (reported == true && mounted) setState(() => _reported = true);
  }
}

enum _ReportStep { write, auth, done }

class _ReportListingSheet extends ConsumerStatefulWidget {
  const _ReportListingSheet({required this.listingId});

  final int listingId;

  @override
  ConsumerState<_ReportListingSheet> createState() =>
      _ReportListingSheetState();
}

class _ReportListingSheetState extends ConsumerState<_ReportListingSheet> {
  final _messageController = TextEditingController();
  ListingReportReason? _reason;
  _ReportStep _step = _ReportStep.write;
  bool _submitting = false;
  String? _error;

  bool get _messageRequired => _reason == ListingReportReason.other;

  @override
  void dispose() {
    _messageController.dispose();
    super.dispose();
  }

  void _handleSubmitPressed() {
    final reason = _reason;
    if (reason == null) {
      setState(() => _error = context.l10n.detailReportReasonRequired);
      return;
    }
    if (_messageRequired && _messageController.text.trim().isEmpty) {
      setState(() => _error = context.l10n.detailReportMessageRequired);
      return;
    }
    setState(() => _error = null);
    if (ref.read(sessionControllerProvider).status ==
        SessionStatus.authenticated) {
      unawaited(_submit(reason));
    } else {
      setState(() => _step = _ReportStep.auth);
    }
  }

  void _handleAuthenticated(AuthUser user) {
    ref.read(sessionControllerProvider).authenticated(user);
    final reason = _reason;
    if (reason != null) unawaited(_submit(reason));
  }

  Future<void> _submit(ListingReportReason reason) async {
    setState(() {
      _submitting = true;
      _error = null;
    });
    final message = _messageController.text.trim();
    final result = await ref
        .read(catalogRepositoryProvider)
        .reportListing(
          widget.listingId,
          reason,
          message.isEmpty ? null : message,
        );
    if (!mounted) return;
    switch (result) {
      case Success():
        setState(() {
          _submitting = false;
          _step = _ReportStep.done;
        });
      case Failure(:final failure):
        setState(() {
          _submitting = false;
          _step = _ReportStep.write;
          _error = _errorMessage(context, failure);
        });
    }
  }

  String _errorMessage(BuildContext context, AppFailure failure) =>
      switch (failure) {
        NetworkFailure() => context.l10n.profileNetworkError,
        ServerFailure(code: 'listing_report.already_reported') =>
          context.l10n.detailReportAlreadyReportedError,
        _ => context.l10n.detailReportError,
      };

  @override
  Widget build(BuildContext context) {
    return PopScope(
      // The "done" step reports success back to the trigger via the pop
      // value below — an implicit dismiss (drag/scrim tap) never reports
      // success, so it must not be mistaken for one either.
      canPop: true,
      child: Padding(
        padding: EdgeInsets.only(
          left: AppSpacing.lg,
          right: AppSpacing.sm,
          top: AppSpacing.sm,
          bottom: MediaQuery.viewInsetsOf(context).bottom + AppSpacing.lg,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Align(
              alignment: Alignment.centerRight,
              child: IconButton(
                tooltip: MaterialLocalizations.of(context).closeButtonLabel,
                onPressed: _submitting
                    ? null
                    : () => Navigator.of(context).pop(_step == _ReportStep.done),
                icon: const Icon(Icons.close),
                visualDensity: VisualDensity.compact,
                constraints: const BoxConstraints(),
                padding: const EdgeInsets.all(AppSpacing.xs),
              ),
            ),
            ...switch (_step) {
              _ReportStep.write => _formChildren(context),
              _ReportStep.auth => [
                OtpFlowBody(
                  headline: Text(
                    context.l10n.detailReportAction,
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  onAuthenticated: _handleAuthenticated,
                ),
              ],
              _ReportStep.done => _successChildren(context),
            },
          ],
        ),
      ),
    );
  }

  List<Widget> _formChildren(BuildContext context) => [
    Text(
      context.l10n.detailReportAction,
      style: Theme.of(
        context,
      ).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
    ),
    const SizedBox(height: AppSpacing.md),
    DropdownButtonFormField<ListingReportReason>(
      key: const Key('catalogReportReason'),
      initialValue: _reason,
      isExpanded: true,
      decoration: InputDecoration(labelText: context.l10n.detailReportReasonLabel),
      items: [
        for (final reason in ListingReportReason.values)
          DropdownMenuItem(value: reason, child: Text(_reasonLabel(context, reason))),
      ],
      onChanged: (value) => setState(() {
        _reason = value;
        _error = null;
      }),
    ),
    const SizedBox(height: AppSpacing.sm),
    TextField(
      controller: _messageController,
      maxLength: 500,
      minLines: 4,
      maxLines: 6,
      decoration: InputDecoration(
        hintText: _messageRequired
            ? context.l10n.detailReportPlaceholder
            : context.l10n.detailReportPlaceholderOptional,
        alignLabelWithHint: true,
      ),
    ),
    if (_error != null) ...[
      const SizedBox(height: AppSpacing.xxs),
      Text(
        _error!,
        style: TextStyle(color: Theme.of(context).colorScheme.error),
      ),
    ],
    const SizedBox(height: AppSpacing.sm),
    FilledButton(
      onPressed: _submitting ? null : _handleSubmitPressed,
      child: _submitting
          ? const SizedBox.square(
              dimension: 20,
              child: CircularProgressIndicator(strokeWidth: 2),
            )
          : Text(context.l10n.detailReportSubmit),
    ),
  ];

  String _reasonLabel(BuildContext context, ListingReportReason reason) =>
      switch (reason) {
        ListingReportReason.spam => context.l10n.detailReportReasonSpam,
        ListingReportReason.misleadingPrice =>
          context.l10n.detailReportReasonMisleadingPrice,
        ListingReportReason.alreadySold =>
          context.l10n.detailReportReasonAlreadySold,
        ListingReportReason.fraud => context.l10n.detailReportReasonFraud,
        ListingReportReason.inappropriateContent =>
          context.l10n.detailReportReasonInappropriateContent,
        ListingReportReason.duplicateListing =>
          context.l10n.detailReportReasonDuplicateListing,
        ListingReportReason.wrongCategory =>
          context.l10n.detailReportReasonWrongCategory,
        ListingReportReason.other => context.l10n.detailReportReasonOther,
      };

  List<Widget> _successChildren(BuildContext context) => [
    Icon(
      Icons.check_circle_outline,
      size: 40,
      color: Theme.of(context).colorScheme.primary,
    ),
    const SizedBox(height: AppSpacing.sm),
    Text(
      context.l10n.detailReportSuccessTitle,
      style: Theme.of(
        context,
      ).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
    ),
    const SizedBox(height: AppSpacing.xs),
    Text(
      context.l10n.detailReportSuccessHint,
      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
        color: Theme.of(context).colorScheme.onSurfaceVariant,
      ),
    ),
    const SizedBox(height: AppSpacing.md),
    OutlinedButton(
      onPressed: () => Navigator.of(context).pop(true),
      child: Text(MaterialLocalizations.of(context).closeButtonLabel),
    ),
  ];
}
