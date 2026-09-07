import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_filter_field.dart';

/// Joined min/max inputs — mirrors web `ConnectedRange` / `CompactRange`.
class CatalogConnectedRange extends StatefulWidget {
  const CatalogConnectedRange({
    required this.fromController,
    required this.toController,
    required this.fromLabel,
    required this.toLabel,
    this.leadingLabel,
    super.key,
  });

  final TextEditingController fromController;
  final TextEditingController toController;
  final String fromLabel;
  final String toLabel;
  final String? leadingLabel;

  @override
  State<CatalogConnectedRange> createState() => _CatalogConnectedRangeState();
}

class _CatalogConnectedRangeState extends State<CatalogConnectedRange> {
  final _fromFocus = FocusNode();
  final _toFocus = FocusNode();

  @override
  void initState() {
    super.initState();
    _fromFocus.addListener(_onFocusChange);
    _toFocus.addListener(_onFocusChange);
  }

  @override
  void dispose() {
    _fromFocus
      ..removeListener(_onFocusChange)
      ..dispose();
    _toFocus
      ..removeListener(_onFocusChange)
      ..dispose();
    super.dispose();
  }

  void _onFocusChange() => setState(() {});

  bool get _focused => _fromFocus.hasFocus || _toFocus.hasFocus;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final borderColor = theme.colorScheme.outlineVariant;
    final divider = VerticalDivider(width: 1, thickness: 1, color: borderColor);

    InputDecoration fieldDecoration(String label) => InputDecoration(
      labelText: label,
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
    );

    final fromField = Expanded(
      child: TextField(
        controller: widget.fromController,
        focusNode: _fromFocus,
        keyboardType: TextInputType.number,
        textInputAction: TextInputAction.next,
        inputFormatters: [FilteringTextInputFormatter.digitsOnly],
        decoration: fieldDecoration(widget.fromLabel),
      ),
    );
    final toField = Expanded(
      child: TextField(
        controller: widget.toController,
        focusNode: _toFocus,
        keyboardType: TextInputType.number,
        textInputAction: TextInputAction.next,
        inputFormatters: [FilteringTextInputFormatter.digitsOnly],
        decoration: fieldDecoration(widget.toLabel),
      ),
    );

    return DecoratedBox(
      decoration: catalogFilterGroupDecoration(context, focused: _focused),
      child: IntrinsicHeight(
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (widget.leadingLabel != null)
              DecoratedBox(
                decoration: BoxDecoration(
                  color: theme.colorScheme.surfaceContainerHighest,
                  border: Border(right: BorderSide(color: borderColor)),
                  borderRadius: const BorderRadius.horizontal(
                    left: Radius.circular(
                      CatalogFilterMetrics.borderRadius - 1,
                    ),
                  ),
                ),
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: AppSpacing.xs,
                  ),
                  child: Center(
                    child: Text(
                      widget.leadingLabel!,
                      style: theme.textTheme.labelMedium?.copyWith(
                        fontWeight: FontWeight.w600,
                        fontSize: 11,
                      ),
                    ),
                  ),
                ),
              ),
            fromField,
            divider,
            Center(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: AppSpacing.xxs),
                child: Text(
                  '–',
                  style: theme.textTheme.labelSmall?.copyWith(
                    color: theme.colorScheme.onSurfaceVariant,
                  ),
                ),
              ),
            ),
            divider,
            toField,
          ],
        ),
      ),
    );
  }
}
