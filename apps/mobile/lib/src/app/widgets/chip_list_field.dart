import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';

/// Label + removable chips + an inline "add" row — shared by the salon
/// profile and business application forms for multi-value fields like
/// addresses (mirrors web's `AddressChipInput`, 2026-09-05). Owns its own
/// add-text field so callers just get an `onAdd(text)`/`onRemove(value)`
/// pair; the caller decides what "add" means (trim/dedupe).
class ChipListField extends StatefulWidget {
  const ChipListField({
    super.key,
    required this.label,
    required this.values,
    required this.enabled,
    required this.addHint,
    required this.onAdd,
    required this.onRemove,
  });

  final String label;
  final List<String> values;
  final bool enabled;
  final String addHint;
  final ValueChanged<String> onAdd;
  final ValueChanged<String> onRemove;

  @override
  State<ChipListField> createState() => _ChipListFieldState();
}

class _ChipListFieldState extends State<ChipListField> {
  final _controller = TextEditingController();

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _add() {
    final text = _controller.text;
    if (text.trim().isEmpty) return;
    widget.onAdd(text);
    _controller.clear();
  }

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Text(widget.label, style: Theme.of(context).textTheme.titleSmall),
      const SizedBox(height: AppSpacing.xs),
      Wrap(
        spacing: AppSpacing.sm,
        runSpacing: AppSpacing.sm,
        children: [
          for (final value in widget.values)
            Chip(
              label: Text(value, overflow: TextOverflow.ellipsis),
              onDeleted: widget.enabled ? () => widget.onRemove(value) : null,
            ),
        ],
      ),
      if (widget.enabled) ...[
        const SizedBox(height: AppSpacing.xs),
        Row(
          children: [
            Expanded(
              child: TextField(
                controller: _controller,
                decoration: InputDecoration(
                  isDense: true,
                  hintText: widget.addHint,
                ),
                onSubmitted: (_) => _add(),
              ),
            ),
            IconButton(
              icon: const Icon(Icons.add),
              tooltip: widget.addHint,
              onPressed: _add,
            ),
          ],
        ),
      ],
    ],
  );
}
