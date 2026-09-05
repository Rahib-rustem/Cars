import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';

/// A single field that opens a checklist sheet and reports the whole
/// selection on confirm — the multi-select equivalent of a dropdown,
/// replacing an always-visible chip grid that ate a lot of vertical space
/// for a selection most applicants only touch once (2026-09-05, istifadəçi:
/// "markaları grid formada göstərmə, multiselect dropdown olsun").
class MultiSelectDropdownField extends StatelessWidget {
  const MultiSelectDropdownField({
    super.key,
    required this.label,
    required this.options,
    required this.selected,
    required this.onChanged,
    this.loading = false,
    this.enabled = true,
  });

  final String label;
  final List<String> options;
  final List<String> selected;
  final ValueChanged<List<String>> onChanged;
  final bool loading;
  final bool enabled;

  @override
  Widget build(BuildContext context) {
    final summary = selected.isEmpty
        ? context.l10n.multiSelectPlaceholder
        : context.l10n.multiSelectCount(selected.length);
    final canTap = enabled && !loading;
    return InkWell(
      onTap: canTap ? () => _open(context) : null,
      child: InputDecorator(
        isEmpty: false,
        decoration: InputDecoration(
          labelText: label,
          floatingLabelBehavior: FloatingLabelBehavior.always,
        ),
        child: Row(
          children: [
            Expanded(
              child: Text(
                summary,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: selected.isEmpty
                    ? TextStyle(
                        color: Theme.of(context).colorScheme.onSurfaceVariant,
                      )
                    : null,
              ),
            ),
            if (loading)
              const SizedBox(
                width: 16,
                height: 16,
                child: CircularProgressIndicator(strokeWidth: 2),
              )
            else
              Icon(
                Icons.arrow_drop_down,
                color: Theme.of(context).colorScheme.onSurfaceVariant,
              ),
          ],
        ),
      ),
    );
  }

  Future<void> _open(BuildContext context) async {
    final result = await showModalBottomSheet<List<String>>(
      context: context,
      isScrollControlled: true,
      builder: (context) =>
          _MultiSelectSheet(title: label, options: options, initial: selected),
    );
    if (result != null) onChanged(result);
  }
}

class _MultiSelectSheet extends StatefulWidget {
  const _MultiSelectSheet({
    required this.title,
    required this.options,
    required this.initial,
  });

  final String title;
  final List<String> options;
  final List<String> initial;

  @override
  State<_MultiSelectSheet> createState() => _MultiSelectSheetState();
}

class _MultiSelectSheetState extends State<_MultiSelectSheet> {
  late final _selected = widget.initial.toSet();

  @override
  Widget build(BuildContext context) => DraggableScrollableSheet(
    initialChildSize: 0.6,
    minChildSize: 0.3,
    maxChildSize: 0.9,
    expand: false,
    builder: (context, scrollController) => SafeArea(
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(
              AppSpacing.lg,
              AppSpacing.md,
              AppSpacing.lg,
              AppSpacing.sm,
            ),
            child: Text(
              widget.title,
              style: Theme.of(context).textTheme.titleMedium,
            ),
          ),
          const Divider(height: 1),
          Expanded(
            child: ListView(
              controller: scrollController,
              children: [
                for (final option in widget.options)
                  CheckboxListTile(
                    value: _selected.contains(option),
                    title: Text(option),
                    onChanged: (checked) => setState(() {
                      if (checked ?? false) {
                        _selected.add(option);
                      } else {
                        _selected.remove(option);
                      }
                    }),
                  ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(AppSpacing.md),
            child: FilledButton(
              onPressed: () => Navigator.of(context).pop(_selected.toList()),
              child: Text(
                _selected.isEmpty
                    ? context.l10n.multiSelectConfirm
                    : context.l10n.multiSelectConfirmCount(_selected.length),
              ),
            ),
          ),
        ],
      ),
    ),
  );
}
