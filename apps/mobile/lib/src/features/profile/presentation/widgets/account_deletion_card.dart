import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';

class AccountDeletionCard extends StatelessWidget {
  const AccountDeletionCard({
    required this.canDelete,
    required this.sendingCode,
    required this.deleting,
    required this.onSendCode,
    required this.onDelete,
    required this.onDeleted,
    super.key,
  });

  final bool canDelete;
  final bool sendingCode;
  final bool deleting;
  final Future<bool> Function() onSendCode;
  final Future<bool> Function(String code) onDelete;
  final VoidCallback onDeleted;

  // Deliberately quiet — a thin outline, not a filled red card, and a plain
  // text button rather than OutlinedButton. The functionality has to be
  // reachable (store policy), but nothing here should read as an invitation;
  // it's the last thing on the screen, styled to blend in until sought out.
  @override
  Widget build(BuildContext context) => Card(
    color: Theme.of(context).colorScheme.surface,
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(AppRadii.md),
      side: BorderSide(
        color: Theme.of(context).colorScheme.error.withValues(alpha: 0.3),
      ),
    ),
    child: Padding(
      padding: const EdgeInsets.all(AppSpacing.md),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            context.l10n.accountDeleteTitle,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
              color: Theme.of(context).colorScheme.error,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: AppSpacing.xs),
          Text(
            canDelete
                ? context.l10n.accountDeleteDescription
                : context.l10n.accountDeleteBlocked,
            style: Theme.of(context).textTheme.bodySmall,
          ),
          const SizedBox(height: AppSpacing.sm),
          Align(
            alignment: Alignment.centerLeft,
            child: TextButton(
              style: TextButton.styleFrom(
                foregroundColor: Theme.of(context).colorScheme.error,
              ),
              onPressed: canDelete && !sendingCode && !deleting
                  ? () => _confirm(context)
                  : null,
              child: Text(context.l10n.accountDeleteAction),
            ),
          ),
        ],
      ),
    ),
  );

  Future<void> _confirm(BuildContext context) async {
    final accepted = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(context.l10n.accountDeleteConfirmTitle),
        content: Text(context.l10n.accountDeleteConfirmDescription),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: Text(context.l10n.authDismiss),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: Text(context.l10n.accountDeleteSendCode),
          ),
        ],
      ),
    );
    if (accepted != true || !context.mounted || !await onSendCode()) return;
    if (!context.mounted) return;
    await _verify(context);
  }

  Future<void> _verify(BuildContext context) async {
    final code = await showDialog<String>(
      context: context,
      barrierDismissible: false,
      builder: (context) => const _DeletionCodeDialog(),
    );
    if (code == null || !await onDelete(code)) return;
    onDeleted();
  }
}

class _DeletionCodeDialog extends StatefulWidget {
  const _DeletionCodeDialog();

  @override
  State<_DeletionCodeDialog> createState() => _DeletionCodeDialogState();
}

class _DeletionCodeDialogState extends State<_DeletionCodeDialog> {
  final _code = TextEditingController();

  @override
  void dispose() {
    _code.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: Text(context.l10n.accountDeleteCodeTitle),
    content: TextField(
      controller: _code,
      autofocus: true,
      keyboardType: TextInputType.number,
      maxLength: 6,
      inputFormatters: [FilteringTextInputFormatter.digitsOnly],
      decoration: InputDecoration(labelText: context.l10n.authCodeLabel),
      onChanged: (_) => setState(() {}),
    ),
    actions: [
      TextButton(
        onPressed: () => Navigator.pop(context),
        child: Text(context.l10n.authDismiss),
      ),
      FilledButton(
        onPressed: _code.text.length == 6
            ? () => Navigator.pop(context, _code.text)
            : null,
        child: Text(context.l10n.accountDeleteFinalAction),
      ),
    ],
  );
}
