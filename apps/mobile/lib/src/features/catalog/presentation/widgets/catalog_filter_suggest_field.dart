import 'dart:async';

import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/media/app_network_image.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_filter_field.dart';

final class CatalogSuggestSection {
  const CatalogSuggestSection({
    required this.key,
    required this.title,
    required this.items,
  });

  final String key;
  final String title;
  final List<VehicleOption> items;
}

/// Type-to-search combobox — mirrors web `FilterSuggestInput`.
class CatalogFilterSuggestField extends StatefulWidget {
  const CatalogFilterSuggestField({
    required this.label,
    required this.value,
    required this.onChanged,
    required this.onSelected,
    required this.loadSections,
    this.disabled = false,
    this.logoUrl,
    super.key,
  });

  final String label;
  final String value;
  final ValueChanged<String> onChanged;
  final ValueChanged<VehicleOption> onSelected;
  final Future<List<CatalogSuggestSection>> Function(String query) loadSections;
  final bool disabled;
  final String? logoUrl;

  @override
  State<CatalogFilterSuggestField> createState() =>
      _CatalogFilterSuggestFieldState();
}

class _CatalogFilterSuggestFieldState extends State<CatalogFilterSuggestField> {
  final _focusNode = FocusNode();
  final _controller = TextEditingController();
  var _open = false;
  var _loading = false;
  List<CatalogSuggestSection> _sections = const [];
  Timer? _debounce;
  var _highlight = 0;

  List<VehicleOption> get _flatItems =>
      _sections.expand((section) => section.items).toList();

  @override
  void initState() {
    super.initState();
    _controller.text = widget.value;
    _focusNode.addListener(_onFocusChange);
  }

  @override
  void didUpdateWidget(covariant CatalogFilterSuggestField oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.value != widget.value && widget.value != _controller.text) {
      _controller.text = widget.value;
    }
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _focusNode
      ..removeListener(_onFocusChange)
      ..dispose();
    _controller.dispose();
    super.dispose();
  }

  void _onFocusChange() {
    if (_focusNode.hasFocus) {
      setState(() => _open = true);
      _scheduleLoad(_controller.text);
    } else {
      setState(() => _open = false);
    }
  }

  void _scheduleLoad(String query) {
    _debounce?.cancel();
    _debounce = Timer(
      Duration(milliseconds: query.trim().isEmpty ? 0 : 220),
      () async {
        if (!mounted) return;
        setState(() => _loading = true);
        final sections = await widget.loadSections(query);
        if (!mounted) return;
        setState(() {
          _loading = false;
          _sections = sections;
          _highlight = 0;
        });
      },
    );
  }

  void _pick(VehicleOption option) {
    widget.onSelected(option);
    _controller.text = option.name;
    setState(() => _open = false);
    _focusNode.unfocus();
  }

  void _clear() {
    widget.onChanged('');
    _controller.clear();
    setState(() {
      _open = true;
      _highlight = 0;
    });
    _scheduleLoad('');
    _focusNode.requestFocus();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final hasValue = _controller.text.trim().isNotEmpty;
    final prefix = widget.logoUrl == null
        ? null
        : Padding(
            padding: const EdgeInsets.only(left: AppSpacing.xs),
            child: ClipOval(
              child: SizedBox(
                width: 16,
                height: 16,
                child: AppNetworkImage(url: widget.logoUrl, memoryWidth: 32),
              ),
            ),
          );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        TextField(
          controller: _controller,
          focusNode: _focusNode,
          enabled: !widget.disabled,
          textInputAction: TextInputAction.next,
          decoration: catalogFilterInputDecoration(
            context,
            label: widget.label,
            floatLabel: _open || hasValue,
            prefixIcon: prefix,
            suffixIcon: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (hasValue && !widget.disabled)
                  IconButton(
                    tooltip: MaterialLocalizations.of(
                      context,
                    ).clearButtonTooltip,
                    icon: Icon(
                      Icons.close,
                      size: 16,
                      color: AppColors.mutedInk,
                    ),
                    onPressed: _clear,
                    visualDensity: VisualDensity.compact,
                    padding: EdgeInsets.zero,
                    constraints: const BoxConstraints(
                      minWidth: 28,
                      minHeight: 28,
                    ),
                  ),
                Icon(
                  _open ? Icons.expand_less : Icons.expand_more,
                  size: 18,
                  color: AppColors.mutedInk,
                ),
                const SizedBox(width: AppSpacing.xxs),
              ],
            ),
          ),
          onChanged: (next) {
            widget.onChanged(next);
            setState(() => _open = true);
            _scheduleLoad(next);
          },
          onTap: () {
            if (!_open) setState(() => _open = true);
            _scheduleLoad(_controller.text);
          },
        ),
        if (_open && !widget.disabled) ...[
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
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxHeight: 288),
              child: _loading
                  ? Padding(
                      padding: const EdgeInsets.all(AppSpacing.sm),
                      child: Align(
                        alignment: AlignmentDirectional.centerStart,
                        child: Text(
                          context.l10n.catalogFilterSuggestLoading,
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: AppColors.mutedInk,
                          ),
                        ),
                      ),
                    )
                  : _flatItems.isEmpty
                  ? Padding(
                      padding: const EdgeInsets.all(AppSpacing.sm),
                      child: Text(
                        context.l10n.catalogFilterSuggestEmpty,
                        style: theme.textTheme.bodySmall?.copyWith(
                          color: AppColors.mutedInk,
                        ),
                      ),
                    )
                  : ListView(
                      shrinkWrap: true,
                      padding: EdgeInsets.zero,
                      children: [
                        for (final section in _sections) ...[
                          if (section.title.isNotEmpty)
                            Padding(
                              padding: const EdgeInsets.fromLTRB(
                                AppSpacing.sm,
                                AppSpacing.xs,
                                AppSpacing.sm,
                                AppSpacing.xxs,
                              ),
                              child: Text(
                                section.title.toUpperCase(),
                                style: theme.textTheme.labelSmall?.copyWith(
                                  color: AppColors.mutedInk,
                                  fontWeight: FontWeight.w600,
                                  letterSpacing: 0.6,
                                ),
                              ),
                            ),
                          for (final item in section.items)
                            _SuggestTile(
                              option: item,
                              highlighted:
                                  _flatItems.indexOf(item) == _highlight,
                              onTap: () => _pick(item),
                            ),
                        ],
                      ],
                    ),
            ),
          ),
        ],
      ],
    );
  }
}

class _SuggestTile extends StatelessWidget {
  const _SuggestTile({
    required this.option,
    required this.highlighted,
    required this.onTap,
  });

  final VehicleOption option;
  final bool highlighted;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Material(
      color: highlighted
          ? theme.colorScheme.primary.withValues(alpha: 0.08)
          : Colors.transparent,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(
            horizontal: AppSpacing.sm,
            vertical: AppSpacing.xs,
          ),
          child: Row(
            children: [
              if (option.logoUrl != null) ...[
                ClipOval(
                  child: SizedBox(
                    width: 16,
                    height: 16,
                    child: AppNetworkImage(
                      url: option.logoUrl,
                      memoryWidth: 32,
                    ),
                  ),
                ),
                const SizedBox(width: AppSpacing.xs),
              ],
              Expanded(
                child: Text(
                  option.name,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: theme.textTheme.bodyMedium,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
