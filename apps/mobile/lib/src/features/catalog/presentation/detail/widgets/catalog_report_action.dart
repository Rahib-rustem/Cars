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
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_providers.dart';

/// Quiet trailing action ("Elanı şikayət et") — tap opens the report sheet
/// straight to the message form, mirroring web's ReportListingModal: sign-in
/// is only asked for after the user has written their message and pressed
/// submit, not up front, and it happens inline in the same sheet (via
/// [OtpFlowBody]) instead of navigating away from it.
class CatalogReportAction extends ConsumerWidget {
  const CatalogReportAction({required this.listingId, super.key});

  final int listingId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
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
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (_) => _ReportListingSheet(listingId: listingId),
    );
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
  _ReportStep _step = _ReportStep.write;
  bool _submitting = false;
  String? _error;

  @override
  void dispose() {
    _messageController.dispose();
    super.dispose();
  }

  void _handleSubmitPressed() {
    final message = _messageController.text.trim();
    if (message.isEmpty) {
      setState(() => _error = context.l10n.detailReportMessageRequired);
      return;
    }
    setState(() => _error = null);
    if (ref.read(sessionControllerProvider).status ==
        SessionStatus.authenticated) {
      unawaited(_submit());
    } else {
      setState(() => _step = _ReportStep.auth);
    }
  }

  void _handleAuthenticated(AuthUser user) {
    ref.read(sessionControllerProvider).authenticated(user);
    unawaited(_submit());
  }

  Future<void> _submit() async {
    setState(() {
      _submitting = true;
      _error = null;
    });
    final message = _messageController.text.trim();
    final result = await ref
        .read(catalogRepositoryProvider)
        .reportListing(widget.listingId, message);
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
        _ => context.l10n.detailReportError,
      };

  @override
  Widget build(BuildContext context) {
    return Padding(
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
          // Explicit close affordance — a bottom sheet this tall, with the
          // keyboard open, can leave no scrim visible to tap-outside-dismiss
          // and swallows drag gestures inside the text field, so relying on
          // the sheet's default dismiss alone left users stuck on it.
          Align(
            alignment: Alignment.centerRight,
            child: IconButton(
              tooltip: MaterialLocalizations.of(context).closeButtonLabel,
              onPressed: _submitting
                  ? null
                  : () => Navigator.of(context).pop(),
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
    TextField(
      controller: _messageController,
      maxLength: 500,
      minLines: 4,
      maxLines: 6,
      autofocus: true,
      decoration: InputDecoration(
        hintText: context.l10n.detailReportPlaceholder,
        errorText: _error,
        alignLabelWithHint: true,
      ),
    ),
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
      onPressed: () => Navigator.of(context).pop(),
      child: Text(MaterialLocalizations.of(context).closeButtonLabel),
    ),
  ];
}
