import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter_defaults.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_filter_field.dart';

/// Type-or-pick year field — mirrors web `YearComboField`.
class CatalogYearComboField extends StatefulWidget {
  const CatalogYearComboField({
    required this.label,
    required this.controller,
    this.onChanged,
    this.embedded = false,
    super.key,
  });

  final String label;
  final TextEditingController controller;
  final ValueChanged<String>? onChanged;
  final bool embedded;

  @override
  State<CatalogYearComboField> createState() => _CatalogYearComboFieldState();
}

class _CatalogYearComboFieldState extends State<CatalogYearComboField> {
  final _focusNode = FocusNode();
  var _open = false;
  var _highlight = 0;

  List<int> get _years => catalogYearOptions();

  List<int> get _filtered {
    final query = widget.controller.text.trim();
    if (query.isEmpty) return _years;
    return _years.where((year) => year.toString().startsWith(query)).toList();
  }

  @override
  void initState() {
    super.initState();
    _focusNode.addListener(() {
      setState(() => _open = _focusNode.hasFocus);
    });
  }

  @override
  void dispose() {
    _focusNode.dispose();
    super.dispose();
  }

  void _pick(int year) {
    widget.controller.text = year.toString();
    widget.onChanged?.call(widget.controller.text);
    setState(() {
      _open = false;
      _highlight = 0;
    });
    _focusNode.unfocus();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final filtered = _filtered;
    final hasValue = widget.controller.text.trim().isNotEmpty;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        TextField(
          controller: widget.controller,
          focusNode: _focusNode,
          keyboardType: TextInputType.number,
          textInputAction: TextInputAction.next,
          inputFormatters: [
            FilteringTextInputFormatter.digitsOnly,
            LengthLimitingTextInputFormatter(4),
          ],
          decoration: widget.embedded
              ? InputDecoration(
                  labelText: widget.label,
                  floatingLabelBehavior: FloatingLabelBehavior.auto,
                  isDense: true,
                  border: InputBorder.none,
                  enabledBorder: InputBorder.none,
                  focusedBorder: InputBorder.none,
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: AppSpacing.sm,
                    vertical: AppSpacing.xs,
                  ),
                  constraints: const BoxConstraints(
                    minHeight: CatalogFilterMetrics.fieldHeight,
                    maxHeight: CatalogFilterMetrics.fieldHeight,
                  ),
                )
              : catalogFilterInputDecoration(
                  context,
                  label: widget.label,
                  floatLabel: _open || hasValue,
                ),
          onChanged: (value) {
            widget.onChanged?.call(value);
            setState(() {
              _open = true;
              _highlight = 0;
            });
          },
          onTap: () => setState(() => _open = true),
        ),
        if (!widget.embedded && _open && filtered.isNotEmpty) ...[
          const SizedBox(height: 4),
          DecoratedBox(
            decoration: BoxDecoration(
              color: theme.colorScheme.surface,
              borderRadius: BorderRadius.circular(AppRadii.md),
              border: Border.all(color: theme.colorScheme.outlineVariant),
            ),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxHeight: 180),
              child: ListView.builder(
                shrinkWrap: true,
                padding: EdgeInsets.zero,
                itemCount: filtered.length,
                itemBuilder: (context, index) {
                  final year = filtered[index];
                  final highlighted = index == _highlight;
                  return Material(
                    color: highlighted
                        ? theme.colorScheme.primary.withValues(alpha: 0.08)
                        : Colors.transparent,
                    child: InkWell(
                      onTap: () => _pick(year),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 10,
                        ),
                        child: Text(
                          year.toString(),
                          style: theme.textTheme.bodyMedium,
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
          ),
        ],
      ],
    );
  }
}
