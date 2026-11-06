import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/inquiries_providers.dart';

/// The salon's quick replies — web's `/dashboard/inquiries/templates`.
class ReplyTemplatesScreen extends ConsumerStatefulWidget {
  const ReplyTemplatesScreen({super.key});

  static const max = 20;

  @override
  ConsumerState<ReplyTemplatesScreen> createState() => _ReplyTemplatesScreenState();
}

class _ReplyTemplatesScreenState extends ConsumerState<ReplyTemplatesScreen> {
  List<ReplyTemplate>? _items;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final result = await ref.read(dealerInquiryRepositoryProvider).templates();
    if (!mounted) return;
    setState(() {
      switch (result) {
        case Success(value: final items):
          _items = items;
          _error = null;
        case Failure(failure: final f):
          _error = f.code;
      }
    });
  }

  Future<void> _edit({ReplyTemplate? template, String? title, String? body}) async {
    final saved = await showModalBottomSheet<(String, String)>(
      context: context,
      isScrollControlled: true,
      builder: (_) => _TemplateEditor(
        title: title ?? template?.title ?? '',
        body: body ?? template?.body ?? '',
      ),
    );
    if (saved == null || !mounted) return;
    final result = await ref.read(dealerInquiryRepositoryProvider)
        .saveTemplate(id: template?.id, title: saved.$1, body: saved.$2);
    if (!mounted) return;
    if (result case Failure(failure: final f)) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(context.l10n.inquiryDealerSaveFailed(f.code))),
      );
      return;
    }
    await _load();
  }

  Future<void> _delete(ReplyTemplate template) async {
    final l10n = context.l10n;
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        content: Text(l10n.replyTemplatesDeleteConfirm(template.title)),
        actions: [
          TextButton(onPressed: () => Navigator.of(context).pop(false), child: Text(l10n.bulkCancel)),
          FilledButton(onPressed: () => Navigator.of(context).pop(true), child: Text(l10n.replyTemplatesDelete)),
        ],
      ),
    );
    if (ok != true) return;
    await ref.read(dealerInquiryRepositoryProvider).deleteTemplate(template.id);
    await _load();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final items = _items;
    final samples = [
      (l10n.replyTemplatesSampleAvailableTitle, l10n.replyTemplatesSampleAvailableBody),
      (l10n.replyTemplatesSampleAddressTitle, l10n.replyTemplatesSampleAddressBody),
      (l10n.replyTemplatesSampleCreditTitle, l10n.replyTemplatesSampleCreditBody),
    ];
    return Scaffold(
      appBar: AppBar(title: Text(l10n.replyTemplatesTitle)),
      floatingActionButton: items == null || items.length >= ReplyTemplatesScreen.max
          ? null
          : FloatingActionButton.extended(
              onPressed: () => _edit(),
              icon: const Icon(Icons.add),
              label: Text(l10n.replyTemplatesAdd),
            ),
      body: SafeArea(
        child: _error != null
            ? Center(child: Text(l10n.dashboardStatsLoadFailed(_error!)))
            : items == null
            ? const Center(child: CircularProgressIndicator())
            : ListView(
                padding: const EdgeInsets.all(AppSpacing.lg),
                children: [
                  Text(l10n.replyTemplatesIntro, style: Theme.of(context).textTheme.bodySmall),
                  const SizedBox(height: AppSpacing.xs),
                  Text(l10n.replyTemplatesCount(items.length), key: const Key('replyTemplatesCount')),
                  const SizedBox(height: AppSpacing.md),
                  if (items.isEmpty) ...[
                    Text(l10n.replyTemplatesEmpty),
                    const SizedBox(height: AppSpacing.sm),
                    Wrap(
                      spacing: AppSpacing.xs,
                      children: [
                        for (final (t, b) in samples)
                          ActionChip(label: Text(t), onPressed: () => _edit(title: t, body: b)),
                      ],
                    ),
                  ],
                  for (final t in items)
                    Card(
                      child: ListTile(
                        key: Key('replyTemplate-${t.id}'),
                        title: Text(t.title),
                        subtitle: Text(t.body),
                        onTap: () => _edit(template: t),
                        trailing: IconButton(
                          onPressed: () => _delete(t),
                          icon: const Icon(Icons.delete_outline),
                          tooltip: l10n.replyTemplatesDelete,
                        ),
                      ),
                    ),
                ],
              ),
      ),
    );
  }
}

class _TemplateEditor extends StatefulWidget {
  const _TemplateEditor({required this.title, required this.body});

  final String title;
  final String body;

  @override
  State<_TemplateEditor> createState() => _TemplateEditorState();
}

class _TemplateEditorState extends State<_TemplateEditor> {
  late final _title = TextEditingController(text: widget.title);
  late final _body = TextEditingController(text: widget.body);

  @override
  void dispose() {
    _title.dispose();
    _body.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final ready = _title.text.trim().isNotEmpty && _body.text.trim().isNotEmpty;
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
          TextField(
            key: const Key('templateTitle'),
            controller: _title,
            maxLength: 60,
            decoration: InputDecoration(labelText: l10n.replyTemplatesName),
            onChanged: (_) => setState(() {}),
          ),
          TextField(
            key: const Key('templateBody'),
            controller: _body,
            maxLength: 1000,
            minLines: 3,
            maxLines: 6,
            decoration: InputDecoration(labelText: l10n.replyTemplatesText),
            onChanged: (_) => setState(() {}),
          ),
          const SizedBox(height: AppSpacing.sm),
          FilledButton(
            onPressed: ready ? () => Navigator.of(context).pop((_title.text, _body.text)) : null,
            child: Text(l10n.inquiryDealerSave),
          ),
        ],
      ),
    );
  }
}
