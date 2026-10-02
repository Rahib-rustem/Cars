import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/otp/widgets/otp_flow_body.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/inquiries_providers.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/seller_avatar.dart';

/// Opens the "message seller" compose sheet reached from the contact bar's Mesaj button
/// (direct, no intermediate sheet before this one — istifadəçi: "alt fixed paneldə
/// butonlara basdıqda birbaşa zəng və ya mesaj açılır"). An anonymous visitor can write
/// their message right away; sign-in is only asked for at submit time, inline in the same
/// sheet — mirrors web's SellerMessageModal and this screen's own CatalogReportAction
/// (istifadəçi: "mesaj yazanda user logged in deyilsə belə icazə ver mesaj yazsın, submit
/// edən zaman login istəyək əgər logged in deyilsə"). On success it navigates straight to
/// the real thread, matching how a reply already works elsewhere in the app.
Future<void> openSellerMessageSheet(
  BuildContext context,
  WidgetRef ref, {
  required int listingId,
  required String listingTitle,
  required String sellerName,
}) async {
  final threadId = await showModalBottomSheet<int>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    backgroundColor: Colors.transparent,
    builder: (_) => _SellerMessageSheet(
      listingId: listingId,
      listingTitle: listingTitle,
      sellerName: sellerName,
    ),
  );
  if (threadId == null || !context.mounted) return;
  await InquiryDetailRoute(inquiryId: threadId).push<void>(context);
}

enum _MessageStep { write, auth }

class _SellerMessageSheet extends ConsumerStatefulWidget {
  const _SellerMessageSheet({
    required this.listingId,
    required this.listingTitle,
    required this.sellerName,
  });

  final int listingId;
  final String listingTitle;
  final String sellerName;

  @override
  ConsumerState<_SellerMessageSheet> createState() =>
      _SellerMessageSheetState();
}

class _SellerMessageSheetState extends ConsumerState<_SellerMessageSheet> {
  late final TextEditingController _controller;
  bool _templateApplied = false;
  _MessageStep _step = _MessageStep.write;
  bool _sending = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // context.l10n depends on an InheritedWidget, which isn't available yet
    // in initState — apply the template here instead, once, so later
    // rebuilds (e.g. from the user typing) never overwrite their edits.
    if (!_templateApplied) {
      _templateApplied = true;
      _controller.text = context.l10n.detailMessageTemplate(
        widget.listingTitle,
      );
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _handleSubmitPressed() {
    if (_controller.text.trim().isEmpty) return;
    setState(() => _error = null);
    if (ref.read(sessionControllerProvider).status ==
        SessionStatus.authenticated) {
      unawaited(_send());
    } else {
      setState(() => _step = _MessageStep.auth);
    }
  }

  void _handleAuthenticated(AuthUser user) {
    ref.read(sessionControllerProvider).authenticated(user);
    unawaited(_send());
  }

  Future<void> _send() async {
    setState(() {
      _sending = true;
      _error = null;
    });
    final result = await ref
        .read(inquiriesRepositoryProvider)
        .createInquiry(widget.listingId, _controller.text.trim());
    if (!mounted) return;
    switch (result) {
      case Success(value: final thread):
        Navigator.pop(context, thread.id);
      case Failure():
        setState(() {
          _sending = false;
          _step = _MessageStep.write;
          _error = context.l10n.inquiriesSendError;
        });
    }
  }

  @override
  Widget build(BuildContext context) => Container(
    margin: const EdgeInsets.all(AppSpacing.sm),
    padding: EdgeInsets.fromLTRB(
      AppSpacing.md,
      AppSpacing.md,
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
            margin: const EdgeInsets.only(bottom: AppSpacing.sm),
            decoration: BoxDecoration(
              color: Theme.of(context).colorScheme.outlineVariant,
              borderRadius: BorderRadius.circular(AppRadii.pill),
            ),
          ),
        ),
        if (_step == _MessageStep.auth)
          OtpFlowBody(
            headline: Text(
              widget.sellerName,
              style: Theme.of(
                context,
              ).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
            ),
            onAuthenticated: _handleAuthenticated,
          )
        else
          ..._formChildren(context),
      ],
    ),
  );

  List<Widget> _formChildren(BuildContext context) => [
    Row(
      children: [
        SellerAvatar(name: widget.sellerName, size: 40),
        const SizedBox(width: AppSpacing.sm),
        Expanded(
          child: Text(
            widget.sellerName,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: Theme.of(
              context,
            ).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
          ),
        ),
        IconButton(
          onPressed: _sending ? null : () => Navigator.pop(context),
          icon: const Icon(Icons.close),
        ),
      ],
    ),
    const SizedBox(height: AppSpacing.sm),
    Container(
      width: double.infinity,
      padding: const EdgeInsets.all(AppSpacing.sm),
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.surfaceContainerLowest,
        borderRadius: BorderRadius.circular(AppRadii.md),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            context.l10n.detailMessageAbout,
            style: Theme.of(context).textTheme.bodySmall?.copyWith(
              color: Theme.of(context).colorScheme.onSurfaceVariant,
            ),
          ),
          Text(
            widget.listingTitle,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: Theme.of(
              context,
            ).textTheme.bodyMedium?.copyWith(fontWeight: FontWeight.w700),
          ),
        ],
      ),
    ),
    const SizedBox(height: AppSpacing.sm),
    TextField(
      controller: _controller,
      autofocus: true,
      enabled: !_sending,
      minLines: 4,
      maxLines: 7,
      maxLength: 2000,
      onChanged: (_) => setState(() {}),
    ),
    if (_error != null) ...[
      const SizedBox(height: AppSpacing.xxs),
      Text(
        _error!,
        style: TextStyle(color: Theme.of(context).colorScheme.error),
      ),
    ],
    const SizedBox(height: AppSpacing.xs),
    SizedBox(
      width: double.infinity,
      child: FilledButton.icon(
        onPressed: _sending || _controller.text.trim().isEmpty
            ? null
            : _handleSubmitPressed,
        icon: _sending
            ? const SizedBox.square(
                dimension: 18,
                child: CircularProgressIndicator(strokeWidth: 2),
              )
            : const Icon(Icons.send_outlined, size: 18),
        label: Text(context.l10n.detailSendMessage),
      ),
    ),
  ];
}
