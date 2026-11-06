import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/shimmer_box.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/core/media/app_network_image.dart';
import 'package:avtoline_mobile/src/core/platform/phone_dialer.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/dealer_inquiry_repository.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/widgets/inquiry_stage_label.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_providers.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/inquiries_providers.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/inquiry_detail_controller.dart';
import 'package:avtoline_mobile/src/features/inquiries/realtime/inquiry_realtime_client.dart';

class InquiryDetailScreen extends ConsumerStatefulWidget {
  const InquiryDetailScreen({required this.inquiryId, super.key});
  final int inquiryId;

  @override
  ConsumerState<InquiryDetailScreen> createState() =>
      _InquiryDetailScreenState();
}

class _InquiryDetailScreenState extends ConsumerState<InquiryDetailScreen> {
  late final InquiryDetailController _controller;
  late final InquiryRealtimeClient _realtime;
  final _message = TextEditingController();

  @override
  void initState() {
    super.initState();
    _controller = InquiryDetailController(
      ref.read(inquiriesRepositoryProvider),
      widget.inquiryId,
    )..addListener(_refresh);
    _realtime = InquiryRealtimeClient(
      ref.read(inquiriesRepositoryProvider),
      ref.read(appEnvironmentProvider).apiBaseUri,
      onInquiryChanged: _controller.load,
    );
    Future<void>.microtask(_controller.load);
    Future<void>.microtask(_realtime.start);
  }

  void _refresh() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    _message.dispose();
    _controller
      ..removeListener(_refresh)
      ..dispose();
    _realtime.stop();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final thread = _controller.thread;
    return Scaffold(
      appBar: AppBar(
        title: Text(thread?.listingTitle ?? context.l10n.inquiriesTitle),
      ),
      body: SafeArea(
        child: Column(
          children: [
            Expanded(child: _body()),
          ],
        ),
      ),
    );
  }

  Future<void> _pickTemplate() async {
    final l10n = context.l10n;
    final result = await ref.read(dealerInquiryRepositoryProvider).templates();
    if (!mounted) return;
    final templates = switch (result) {
      Success(value: final v) => v,
      Failure() => const <ReplyTemplate>[],
    };
    final picked = await showModalBottomSheet<ReplyTemplate>(
      context: context,
      builder: (context) => SafeArea(
        child: ListView(
          shrinkWrap: true,
          children: [
            if (templates.isEmpty) ListTile(title: Text(l10n.inquiryNoTemplates)),
            for (final t in templates)
              ListTile(
                title: Text(t.title),
                subtitle: Text(t.body, maxLines: 2, overflow: TextOverflow.ellipsis),
                onTap: () => Navigator.of(context).pop(t),
              ),
            ListTile(
              leading: const Icon(Icons.edit_note),
              title: Text(l10n.replyTemplatesManage),
              onTap: () {
                Navigator.of(context).pop();
                const ReplyTemplatesRoute().push<void>(this.context);
              },
            ),
          ],
        ),
      ),
    );
    if (picked == null) return;
    // Inserted, never sent — the dealer can still edit it.
    final current = _message.text.trimRight();
    _message.text = current.isEmpty ? picked.body : '$current\n${picked.body}';
  }

  Future<void> _openDealerSheet(InquiryThread thread) async {
    final l10n = context.l10n;
    final saved = await showModalBottomSheet<({InquiryDealerStage? stage, String? note})>(
      context: context,
      isScrollControlled: true,
      builder: (_) => DealerInquirySheet(thread: thread, repository: ref.read(dealerInquiryRepositoryProvider)),
    );
    if (saved == null || !mounted) return;
    final becameSold = saved.stage == InquiryDealerStage.sold && thread.dealerStage != InquiryDealerStage.sold;
    _controller.applyDealerFields(saved.stage, saved.note);
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(l10n.inquiryDealerSaved)));
    final listingId = thread.listingId;
    if (!becameSold || listingId == null) return;
    final yes = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(l10n.inquiryMarkCarSoldTitle),
        content: Text(l10n.inquiryMarkCarSoldBody),
        actions: [
          TextButton(onPressed: () => Navigator.of(context).pop(false), child: Text(l10n.bulkCancel)),
          FilledButton(onPressed: () => Navigator.of(context).pop(true), child: Text(l10n.inquiryMarkCarSoldYes)),
        ],
      ),
    );
    if (yes == true) {
      final result = await ref.read(listingManagementRepositoryProvider).markSold(listingId);
      if (!mounted) return;
      if (result case Failure(failure: final f)) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(l10n.inquiryDealerSaveFailed(f.code))),
        );
      }
    }
  }

  Widget _body() {
    if (_controller.loading && _controller.thread == null) {
      return const _InquiryDetailSkeleton();
    }
    final thread = _controller.thread;
    if (thread == null) {
      return Center(
        child: FilledButton(
          onPressed: _controller.load,
          child: Text(context.l10n.catalogRetry),
        ),
      );
    }
    final salon = thread.role == InquiryRole.seller && thread.dealerStage != null;
    return Column(
      children: [
        _InquiryHeader(
          thread: thread,
          phoneDialer: ref.read(phoneDialerProvider),
        ),
        // The salon's own tools, written out (no icon-only actions) — web's
        // DealerInquiryBar under the buyer header.
        if (salon)
          _DealerStageBar(thread: thread, onEdit: () => _openDealerSheet(thread)),
        Expanded(
          child: ListView.builder(
            padding: const EdgeInsets.all(AppSpacing.md),
            itemCount: thread.messages.length,
            itemBuilder: (context, index) => _MessageBubble(
              message: thread.messages[index],
              mine: thread.messages[index].role == thread.role,
            ),
          ),
        ),
        if (_controller.failure != null)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: AppSpacing.md),
            child: Text(
              context.l10n.inquiriesSendError,
              style: TextStyle(color: Theme.of(context).colorScheme.error),
            ),
          ),
        if (salon && thread.canSend)
          Padding(
            padding: const EdgeInsets.fromLTRB(AppSpacing.md, AppSpacing.xs, AppSpacing.md, 0),
            child: Align(
              alignment: AlignmentDirectional.centerStart,
              child: OutlinedButton.icon(
                key: const Key('inquiryInsertTemplate'),
                onPressed: _pickTemplate,
                icon: const Icon(Icons.quickreply_outlined, size: 18),
                label: Text(context.l10n.inquiryInsertTemplate),
              ),
            ),
          ),
        _Composer(
          controller: _message,
          sending: _controller.sending,
          enabled: thread.canSend,
          onSend: _send,
        ),
      ],
    );
  }

  Future<void> _send() async {
    final sent = await _controller.send(_message.text);
    if (sent) _message.clear();
  }
}

/// Listing link + counterpart name + direct call, above the message list.
/// `contactPhone` is already unmasked on an established thread (see
/// [InquiryThread.contactPhone]), so this is a plain button — no
/// reveal/loading state machine like the catalog listing's contact actions.
class _InquiryHeader extends StatelessWidget {
  const _InquiryHeader({required this.thread, required this.phoneDialer});

  final InquiryThread thread;
  final PhoneDialer phoneDialer;

  @override
  Widget build(BuildContext context) {
    final showListing =
        thread.listingId != null && thread.listingTitle.trim().isNotEmpty;
    final showContactName = thread.contactName.trim().isNotEmpty;
    final phone = thread.contactPhone?.trim();
    final showCall = phone != null && phone.isNotEmpty;
    if (!showListing && !showContactName && !showCall) {
      return const SizedBox.shrink();
    }
    final colors = Theme.of(context).colorScheme;
    return Material(
      color: colors.surfaceContainerLow,
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.sm),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (showListing)
              InkWell(
                onTap: () => CatalogDetailRoute(
                  listingId: thread.listingId!,
                ).push(context),
                child: Row(
                  children: [
                    ClipRRect(
                      borderRadius: BorderRadius.circular(AppRadii.sm),
                      child: SizedBox(
                        width: 44,
                        height: 44,
                        child: thread.listingImageUrl == null
                            ? ColoredBox(
                                color: colors.surfaceContainerHighest,
                                child: Icon(
                                  Icons.directions_car_outlined,
                                  color: colors.onSurfaceVariant,
                                ),
                              )
                            : AppNetworkImage(
                                url: thread.listingImageUrl,
                                memoryWidth: 88,
                              ),
                      ),
                    ),
                    const SizedBox(width: AppSpacing.sm),
                    Expanded(
                      child: Text(
                        thread.listingTitle,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.bodyMedium,
                      ),
                    ),
                    const SizedBox(width: AppSpacing.xs),
                    Text(
                      context.l10n.inquiriesViewListing,
                      style: Theme.of(
                        context,
                      ).textTheme.labelSmall?.copyWith(color: colors.primary),
                    ),
                  ],
                ),
              ),
            if (showContactName || showCall) ...[
              if (showListing) const SizedBox(height: AppSpacing.sm),
              Row(
                children: [
                  if (showContactName)
                    Expanded(
                      child: Text(
                        thread.contactName,
                        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  if (showCall)
                    TextButton.icon(
                      onPressed: () => phoneDialer.call(phone),
                      icon: const Icon(Icons.phone_outlined, size: 18),
                      label: Text(context.l10n.detailCallPhone(phone)),
                    ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}

/// Alternating bubble-shaped placeholders, matching the eventual chat
/// layout, instead of a spinner floating alone in the message area.
class _InquiryDetailSkeleton extends StatelessWidget {
  const _InquiryDetailSkeleton();

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: ListView(
      padding: const EdgeInsets.all(AppSpacing.md),
      children: [
        for (final mine in const [false, true, false, true, true])
          Align(
            alignment: mine ? Alignment.centerRight : Alignment.centerLeft,
            child: Padding(
              padding: const EdgeInsets.only(bottom: AppSpacing.sm),
              child: ShimmerBox(
                width: 180,
                height: 40,
                borderRadius: AppRadii.md,
              ),
            ),
          ),
      ],
    ),
  );
}

class _MessageBubble extends StatelessWidget {
  const _MessageBubble({required this.message, required this.mine});
  final InquiryMessage message;
  final bool mine;

  @override
  Widget build(BuildContext context) => Align(
    alignment: mine ? Alignment.centerRight : Alignment.centerLeft,
    child: Container(
      constraints: const BoxConstraints(maxWidth: 320),
      margin: const EdgeInsets.only(bottom: AppSpacing.sm),
      padding: const EdgeInsets.all(AppSpacing.sm),
      decoration: BoxDecoration(
        color: mine
            ? Theme.of(context).colorScheme.primaryContainer
            : Theme.of(context).colorScheme.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(AppRadii.md),
      ),
      child: message.sentByName == null
          ? Text(message.body)
          : Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  message.sentByName!,
                  key: Key('sentBy-${message.id}'),
                  style: Theme.of(context).textTheme.labelSmall,
                ),
                Text(message.body),
              ],
            ),
    ),
  );
}

class _Composer extends StatelessWidget {
  const _Composer({
    required this.controller,
    required this.sending,
    required this.enabled,
    required this.onSend,
  });
  final TextEditingController controller;
  final bool sending;
  final bool enabled;
  final VoidCallback onSend;

  @override
  Widget build(BuildContext context) => Material(
    elevation: 8,
    child: Padding(
      padding: const EdgeInsets.all(AppSpacing.sm),
      child: Row(
        children: [
          Expanded(
            child: TextField(
              controller: controller,
              enabled: enabled && !sending,
              maxLength: 2000,
              minLines: 1,
              maxLines: 4,
              decoration: InputDecoration(
                hintText: context.l10n.inquiriesMessageHint,
                counterText: '',
              ),
            ),
          ),
          IconButton.filled(
            tooltip: context.l10n.inquiriesSend,
            onPressed: enabled && !sending ? onSend : null,
            icon: sending
                ? const SizedBox.square(
                    dimension: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.send),
          ),
        ],
      ),
    ),
  );
}

/// Stage and private note at a glance under the buyer header, with a
/// written-out "Edit" — opens [DealerInquirySheet].
class _DealerStageBar extends StatelessWidget {
  const _DealerStageBar({required this.thread, required this.onEdit});

  final InquiryThread thread;
  final VoidCallback onEdit;

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final theme = Theme.of(context);
    final note = thread.dealerNote?.trim() ?? '';
    return Material(
      color: theme.colorScheme.surfaceContainerLow,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(AppSpacing.md, AppSpacing.sm, AppSpacing.xs, AppSpacing.sm),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            InquiryStageChip(key: const Key('inquiryDetailStage'), stage: thread.dealerStage!),
            const SizedBox(width: AppSpacing.sm),
            Expanded(
              child: Text(
                note.isEmpty ? l10n.inquiryDealerNoNote : note,
                key: const Key('inquiryDetailNote'),
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: theme.textTheme.bodySmall?.copyWith(
                  color: note.isEmpty ? theme.colorScheme.onSurfaceVariant : null,
                  fontStyle: note.isEmpty ? FontStyle.italic : null,
                ),
              ),
            ),
            TextButton(
              key: const Key('inquiryDealerSheet'),
              onPressed: onEdit,
              child: Text(l10n.inquiryDealerEdit),
            ),
          ],
        ),
      ),
    );
  }
}

/// Stage + private note for one conversation — web's `DealerInquiryBar`.
/// Pops with what the server saved, or nothing when the dealer closes it.
class DealerInquirySheet extends StatefulWidget {
  const DealerInquirySheet({required this.thread, required this.repository, super.key});

  final InquiryThread thread;
  final DealerInquiryRepository repository;

  @override
  State<DealerInquirySheet> createState() => _DealerInquirySheetState();
}

class _DealerInquirySheetState extends State<DealerInquirySheet> {
  late InquiryDealerStage _stage = widget.thread.dealerStage ?? InquiryDealerStage.newLead;
  late final _note = TextEditingController(text: widget.thread.dealerNote ?? '');
  bool _saving = false;
  String? _error;

  @override
  void dispose() {
    _note.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    setState(() {
      _saving = true;
      _error = null;
    });
    final result = await widget.repository.update(widget.thread.id, stage: _stage, note: _note.text);
    if (!mounted) return;
    switch (result) {
      case Success(value: final saved):
        Navigator.of(context).pop(saved);
      case Failure(failure: final f):
        setState(() {
          _saving = false;
          _error = f.code;
        });
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    return Padding(
      padding: EdgeInsets.only(
        left: AppSpacing.lg,
        right: AppSpacing.lg,
        top: AppSpacing.lg,
        bottom: MediaQuery.viewInsetsOf(context).bottom + AppSpacing.lg,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(l10n.inquiryDealerSheetTitle, style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: AppSpacing.sm),
          Wrap(
            spacing: AppSpacing.xs,
            runSpacing: AppSpacing.xs,
            children: [
              for (final s in InquiryDealerStage.values)
                ChoiceChip(
                  key: Key('stage-${s.code}'),
                  label: Text(inquiryStageLabel(context, s)),
                  selected: _stage == s,
                  onSelected: (_) => setState(() => _stage = s),
                ),
            ],
          ),
          const SizedBox(height: AppSpacing.sm),
          TextField(
            key: const Key('dealerNote'),
            controller: _note,
            maxLength: 2000,
            minLines: 2,
            maxLines: 5,
            decoration: InputDecoration(
              labelText: l10n.inquiryDealerNote,
              helperText: l10n.inquiryDealerNoteHint,
            ),
          ),
          if (_error != null)
            Text(
              l10n.inquiryDealerSaveFailed(_error!),
              style: TextStyle(color: Theme.of(context).colorScheme.error),
            ),
          const SizedBox(height: AppSpacing.sm),
          FilledButton(
            onPressed: _saving ? null : _save,
            child: Text(l10n.inquiryDealerSave),
          ),
        ],
      ),
    );
  }
}

