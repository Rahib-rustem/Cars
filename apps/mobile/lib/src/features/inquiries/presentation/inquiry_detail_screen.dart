import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/app/widgets/shimmer_box.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';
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
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: Text(
        _controller.thread?.listingTitle ?? context.l10n.inquiriesTitle,
      ),
    ),
    body: SafeArea(child: _body()),
  );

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
    return Column(
      children: [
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
      child: Text(message.body),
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
