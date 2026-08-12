import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';

class CatalogFilterSheet extends StatefulWidget {
  const CatalogFilterSheet({required this.initial, super.key});

  final CatalogFilter initial;

  @override
  State<CatalogFilterSheet> createState() => _CatalogFilterSheetState();
}

class _CatalogFilterSheetState extends State<CatalogFilterSheet> {
  late final TextEditingController _make;
  late final TextEditingController _model;
  late final TextEditingController _yearMin;
  late final TextEditingController _priceMax;

  @override
  void initState() {
    super.initState();
    _make = TextEditingController(text: widget.initial.make);
    _model = TextEditingController(text: widget.initial.model);
    _yearMin = TextEditingController(text: widget.initial.yearMin?.toString());
    _priceMax = TextEditingController(
      text: widget.initial.priceMax?.toString(),
    );
  }

  @override
  void dispose() {
    _make.dispose();
    _model.dispose();
    _yearMin.dispose();
    _priceMax.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.fromLTRB(
        AppSpacing.md,
        AppSpacing.lg,
        AppSpacing.md,
        MediaQuery.viewInsetsOf(context).bottom + AppSpacing.md,
      ),
      child: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              context.l10n.catalogFilter,
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            const SizedBox(height: AppSpacing.lg),
            TextField(
              controller: _make,
              textInputAction: TextInputAction.next,
              decoration: InputDecoration(labelText: context.l10n.catalogMake),
            ),
            const SizedBox(height: AppSpacing.md),
            TextField(
              controller: _model,
              textInputAction: TextInputAction.next,
              decoration: InputDecoration(labelText: context.l10n.catalogModel),
            ),
            const SizedBox(height: AppSpacing.md),
            TextField(
              controller: _yearMin,
              keyboardType: TextInputType.number,
              textInputAction: TextInputAction.next,
              decoration: InputDecoration(
                labelText: context.l10n.catalogMinYear,
              ),
            ),
            const SizedBox(height: AppSpacing.md),
            TextField(
              controller: _priceMax,
              keyboardType: TextInputType.number,
              decoration: InputDecoration(
                labelText: context.l10n.catalogMaxPrice,
              ),
            ),
            const SizedBox(height: AppSpacing.lg),
            FilledButton(
              onPressed: () => Navigator.pop(context, _filter),
              child: Text(context.l10n.catalogApplyFilter),
            ),
            TextButton(
              onPressed: () => Navigator.pop(context, const CatalogFilter()),
              child: Text(context.l10n.catalogClearFilter),
            ),
          ],
        ),
      ),
    );
  }

  CatalogFilter get _filter => CatalogFilter(
    make: _nullable(_make.text),
    model: _nullable(_model.text),
    yearMin: int.tryParse(_yearMin.text),
    priceMax: num.tryParse(_priceMax.text),
  );

  String? _nullable(String value) {
    final trimmed = value.trim();
    return trimmed.isEmpty ? null : trimmed;
  }
}
