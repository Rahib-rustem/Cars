import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_meta.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_filter_field.dart';

/// Swatch grid color picker — mirrors web `ColorSelect`.
class CatalogFilterColorSelect extends StatefulWidget {
  const CatalogFilterColorSelect({
    required this.label,
    required this.colors,
    required this.value,
    required this.onChanged,
    this.enabled = true,
    super.key,
  });

  final String label;
  final List<CatalogColorOption> colors;
  final String? value;
  final ValueChanged<String?> onChanged;
  final bool enabled;

  @override
  State<CatalogFilterColorSelect> createState() =>
      _CatalogFilterColorSelectState();
}

class _CatalogFilterColorSelectState extends State<CatalogFilterColorSelect> {
  var _open = false;

  CatalogColorOption? get _selected {
    final current = widget.value?.trim();
    if (current == null || current.isEmpty) return null;
    for (final color in widget.colors) {
      if (color.name.toLowerCase() == current.toLowerCase()) return color;
    }
    return null;
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final selected = _selected;
    final floated = _open || selected != null;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        InkWell(
          borderRadius: BorderRadius.circular(
            CatalogFilterMetrics.borderRadius,
          ),
          onTap: widget.enabled ? () => setState(() => _open = !_open) : null,
          child: InputDecorator(
            isFocused: _open,
            decoration: catalogFilterInputDecoration(
              context,
              label: widget.label,
              floatLabel: floated,
              suffixIcon: Icon(
                _open ? Icons.expand_less : Icons.expand_more,
                size: 18,
                color: AppColors.mutedInk,
              ),
            ),
            child: Row(
              children: [
                if (selected != null) ...[
                  _ColorSwatch(hex: selected.hex, size: 16),
                  const SizedBox(width: AppSpacing.xs),
                ],
                Expanded(
                  child: Text(
                    selected?.name ?? (floated ? '' : widget.label),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: selected == null
                        ? theme.textTheme.bodyMedium?.copyWith(
                            color: AppColors.mutedInk,
                          )
                        : theme.textTheme.bodyMedium,
                  ),
                ),
              ],
            ),
          ),
        ),
        if (_open && widget.enabled) ...[
          const SizedBox(height: AppSpacing.xxs),
          DecoratedBox(
            decoration: BoxDecoration(
              color: theme.colorScheme.surface,
              borderRadius: BorderRadius.circular(AppRadii.md),
              border: Border.all(color: theme.colorScheme.outlineVariant),
              boxShadow: const [
                BoxShadow(
                  color: Color(0x1A000000),
                  blurRadius: 8,
                  offset: Offset(0, 2),
                ),
              ],
            ),
            child: Padding(
              padding: const EdgeInsets.all(AppSpacing.sm),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  OutlinedButton(
                    onPressed: () {
                      widget.onChanged(null);
                      setState(() => _open = false);
                    },
                    style: OutlinedButton.styleFrom(
                      minimumSize: const Size(0, 36),
                      foregroundColor: selected == null
                          ? theme.colorScheme.primary
                          : theme.colorScheme.onSurface,
                      backgroundColor: selected == null
                          ? theme.colorScheme.primary.withValues(alpha: 0.08)
                          : null,
                      side: BorderSide(
                        color: selected == null
                            ? theme.colorScheme.primary
                            : theme.colorScheme.outlineVariant,
                      ),
                    ),
                    child: Text(
                      context.l10n.catalogClearFilter,
                      style: theme.textTheme.labelLarge?.copyWith(
                        fontWeight: FontWeight.w600,
                        fontSize: 12,
                      ),
                    ),
                  ),
                  const SizedBox(height: AppSpacing.xs),
                  GridView.builder(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    gridDelegate:
                        const SliverGridDelegateWithFixedCrossAxisCount(
                          crossAxisCount: 6,
                          mainAxisSpacing: AppSpacing.xxs + 2,
                          crossAxisSpacing: AppSpacing.xxs + 2,
                        ),
                    itemCount: widget.colors.length,
                    itemBuilder: (context, index) {
                      final color = widget.colors[index];
                      final active = selected?.id == color.id;
                      return Semantics(
                        button: true,
                        label: color.name,
                        selected: active,
                        child: InkWell(
                          borderRadius: BorderRadius.circular(AppRadii.sm),
                          onTap: () {
                            widget.onChanged(color.name);
                            setState(() => _open = false);
                          },
                          child: DecoratedBox(
                            decoration: BoxDecoration(
                              color: _parseHex(color.hex),
                              borderRadius: BorderRadius.circular(AppRadii.sm),
                              border: Border.all(
                                color: active
                                    ? theme.colorScheme.primary
                                    : theme.colorScheme.outlineVariant,
                                width: active ? 2 : 1,
                              ),
                            ),
                            child: active
                                ? Center(
                                    child: Icon(
                                      Icons.check,
                                      size: 14,
                                      color: theme.colorScheme.primary,
                                    ),
                                  )
                                : null,
                          ),
                        ),
                      );
                    },
                  ),
                ],
              ),
            ),
          ),
        ],
      ],
    );
  }
}

class _ColorSwatch extends StatelessWidget {
  const _ColorSwatch({required this.hex, this.size = 16});

  final String? hex;
  final double size;

  @override
  Widget build(BuildContext context) => Container(
    width: size,
    height: size,
    decoration: BoxDecoration(
      color: _parseHex(hex),
      shape: BoxShape.circle,
      border: Border.all(color: Colors.black.withValues(alpha: 0.1)),
    ),
  );
}

Color _parseHex(String? hex) {
  if (hex == null || hex.trim().isEmpty) return AppColors.border;
  final cleaned = hex.trim().replaceFirst('#', '');
  if (cleaned.length == 6) {
    return Color(int.parse('FF$cleaned', radix: 16));
  }
  if (cleaned.length == 8) {
    return Color(int.parse(cleaned, radix: 16));
  }
  return AppColors.border;
}
