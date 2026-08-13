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
  const InquiryStartButton({required this.listingId, super.key});
  final int listingId;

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
      label: Text(context.l10n.inquiriesContactSeller),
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
      builder: (_) => const _InquiryComposerSheet(),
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
  const _InquiryComposerSheet();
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
  Widget build(BuildContext context) => Padding(
    padding: EdgeInsets.fromLTRB(
      AppSpacing.md,
      AppSpacing.md,
      AppSpacing.md,
      MediaQuery.viewInsetsOf(context).bottom + AppSpacing.md,
    ),
    child: Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          context.l10n.inquiriesContactSeller,
          style: Theme.of(context).textTheme.titleLarge,
        ),
        const SizedBox(height: AppSpacing.md),
        TextField(
          controller: _controller,
          autofocus: true,
          minLines: 3,
          maxLines: 6,
          maxLength: 2000,
          decoration: InputDecoration(
            hintText: context.l10n.inquiriesMessageHint,
          ),
          onChanged: (_) => setState(() {}),
        ),
        FilledButton(
          onPressed: _controller.text.trim().isEmpty
              ? null
              : () => Navigator.pop(context, _controller.text.trim()),
          child: Text(context.l10n.inquiriesSend),
        ),
      ],
    ),
  );
}
