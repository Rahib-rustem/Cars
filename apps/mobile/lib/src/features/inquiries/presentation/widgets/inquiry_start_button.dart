import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/inquiries_providers.dart';

class InquiryStartButton extends ConsumerStatefulWidget {
  const InquiryStartButton({
    required this.listingId,
    this.sellerName,
    super.key,
  });
  final int listingId;
  final String? sellerName;

  @override
  ConsumerState<InquiryStartButton> createState() => _InquiryStartButtonState();
}

class _InquiryStartButtonState extends ConsumerState<InquiryStartButton> {
  bool _sending = false;

  @override
  Widget build(BuildContext context) => SizedBox(
    width: double.infinity,
    child: OutlinedButton.icon(
      onPressed: _sending ? null : _openComposer,
      icon: _sending
          ? const SizedBox.square(
              dimension: 18,
              child: CircularProgressIndicator(strokeWidth: 2),
            )
          : const Icon(Icons.chat_bubble_outline),
      label: Text(context.l10n.inquiriesMessageAction),
    ),
  );

  Future<void> _openComposer() async {
    if (ref.read(sessionControllerProvider).status !=
        SessionStatus.authenticated) {
      await const OtpRoute().push<void>(context);
      if (!mounted ||
          ref.read(sessionControllerProvider).status !=
              SessionStatus.authenticated) {
        return;
      }
    }
    final message = await showModalBottomSheet<String>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _InquiryComposerSheet(sellerName: widget.sellerName),
    );
    if (message == null || !mounted) return;
    setState(() => _sending = true);
    final result = await ref
        .read(inquiriesRepositoryProvider)
        .createInquiry(widget.listingId, message);
    if (!mounted) return;
    setState(() => _sending = false);
    switch (result) {
      case Success(value: final thread):
        await InquiryDetailRoute(inquiryId: thread.id).push<void>(context);
      case Failure():
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(context.l10n.inquiriesSendError)),
        );
    }
  }
}

class _InquiryComposerSheet extends StatefulWidget {
  const _InquiryComposerSheet({this.sellerName});
  final String? sellerName;
  @override
  State<_InquiryComposerSheet> createState() => _InquiryComposerSheetState();
}

class _InquiryComposerSheetState extends State<_InquiryComposerSheet> {
  final _controller = TextEditingController();
  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Container(
    margin: const EdgeInsets.all(AppSpacing.sm),
    padding: EdgeInsets.fromLTRB(
      AppSpacing.md,
      AppSpacing.sm,
      AppSpacing.md,
      MediaQuery.viewInsetsOf(context).bottom + AppSpacing.md,
    ),
    decoration: BoxDecoration(
      color: Theme.of(context).colorScheme.surface,
      borderRadius: BorderRadius.circular(AppRadii.lg),
      boxShadow: const [
        BoxShadow(color: Colors.black26, blurRadius: 24, offset: Offset(0, 8)),
      ],
    ),
    child: Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Center(
          child: Container(
            width: 40,
            height: 4,
            decoration: BoxDecoration(
              color: Theme.of(context).colorScheme.outlineVariant,
              borderRadius: BorderRadius.circular(AppRadii.pill),
            ),
          ),
        ),
        const SizedBox(height: AppSpacing.xs),
        Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    context.l10n.inquiriesContactSeller,
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  if (widget.sellerName?.trim().isNotEmpty ?? false)
                    Text(
                      widget.sellerName!.trim(),
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: Theme.of(context).colorScheme.onSurfaceVariant,
                      ),
                    ),
                ],
              ),
            ),
            IconButton(
              onPressed: () => Navigator.pop(context),
              icon: const Icon(Icons.close),
            ),
          ],
        ),
        const Divider(),
        TextField(
          controller: _controller,
          autofocus: true,
          minLines: 4,
          maxLines: 7,
          maxLength: 2000,
          decoration: InputDecoration(
            hintText: context.l10n.inquiriesMessageHint,
            alignLabelWithHint: true,
          ),
          onChanged: (_) => setState(() {}),
        ),
        const SizedBox(height: AppSpacing.xs),
        Align(
          alignment: Alignment.centerRight,
          child: FilledButton.icon(
            onPressed: _controller.text.trim().isEmpty
                ? null
                : () => Navigator.pop(context, _controller.text.trim()),
            icon: const Icon(Icons.send_outlined, size: 18),
            label: Text(context.l10n.inquiriesSend),
          ),
        ),
      ],
    ),
  );
}
