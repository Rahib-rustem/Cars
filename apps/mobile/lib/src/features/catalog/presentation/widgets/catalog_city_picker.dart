import 'dart:async';

import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_filter_field.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';

/// Same shortlist as web `POPULAR_CITIES` in `carFilterUtils.ts`.
const catalogPopularCityNames = [
  'Bakı',
  'Gəncə',
  'Sumqayıt',
  'Mingəçevir',
  'Şirvan',
  'Naxçıvan',
];

typedef CatalogCitySearchFn =
    Future<Result<List<VehicleOption>>> Function(String query);

/// Searchable city field — mirrors web `CitySelect` / listing `ListingCityPicker`.
class CatalogCityPicker extends StatelessWidget {
  const CatalogCityPicker({
    required this.value,
    required this.searchCities,
    required this.onChanged,
    super.key,
  });

  final String? value;
  final CatalogCitySearchFn searchCities;
  final ValueChanged<String?> onChanged;

  @override
  Widget build(BuildContext context) {
    final selected = value?.trim() ?? '';
    final hasValue = selected.isNotEmpty;
    return InkWell(
      key: const Key('catalogFilterCityField'),
      borderRadius: BorderRadius.circular(AppRadii.md),
      onTap: () => _openPicker(context),
      child: InputDecorator(
        decoration: catalogFilterInputDecoration(
          context,
          label: context.l10n.catalogFilterLocation,
          floatLabel: hasValue,
          suffixIcon: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (hasValue)
                IconButton(
                  tooltip: context.l10n.catalogClearFilter,
                  icon: const Icon(Icons.close, size: 16),
                  onPressed: () => onChanged(null),
                  visualDensity: VisualDensity.compact,
                  padding: EdgeInsets.zero,
                  constraints: const BoxConstraints(
                    minWidth: 28,
                    minHeight: 28,
                  ),
                ),
              const Icon(
                Icons.expand_more,
                size: 18,
                color: AppColors.mutedInk,
              ),
              const SizedBox(width: AppSpacing.xxs),
            ],
          ),
        ),
        child: Text(
          hasValue ? selected : context.l10n.catalogFilterAnyCity,
          overflow: TextOverflow.ellipsis,
          style: hasValue
              ? null
              : Theme.of(
                  context,
                ).textTheme.bodyMedium?.copyWith(color: AppColors.mutedInk),
        ),
      ),
    );
  }

  Future<void> _openPicker(BuildContext context) async {
    final selected = await showModalBottomSheet<VehicleOption>(
      context: context,
      isScrollControlled: true,
      builder: (context) =>
          _CatalogCitySheet(searchCities: searchCities, initialQuery: value),
    );
    if (selected != null) {
      onChanged(selected.name);
    }
  }
}

class _CatalogCitySheet extends StatefulWidget {
  const _CatalogCitySheet({required this.searchCities, this.initialQuery});

  final CatalogCitySearchFn searchCities;
  final String? initialQuery;

  @override
  State<_CatalogCitySheet> createState() => _CatalogCitySheetState();
}

class _CatalogCitySheetState extends State<_CatalogCitySheet> {
  late final TextEditingController _search;
  Timer? _debounce;
  var _query = '';
  var _loading = true;
  List<VehicleOption> _results = const [];

  @override
  void initState() {
    super.initState();
    _search = TextEditingController(text: widget.initialQuery ?? '');
    _query = widget.initialQuery ?? '';
    _fetch(_query.trim());
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _search.dispose();
    super.dispose();
  }

  void _onQueryChanged(String value) {
    setState(() => _query = value);
    _debounce?.cancel();
    final trimmed = value.trim();
    _debounce = Timer(
      trimmed.isEmpty ? Duration.zero : const Duration(milliseconds: 300),
      () => _fetch(trimmed),
    );
  }

  Future<void> _fetch(String query) async {
    setState(() => _loading = true);
    final result = await widget.searchCities(query);
    if (!mounted) return;
    setState(() {
      _loading = false;
      _results = switch (result) {
        Success(value: final loaded) => loaded,
        Failure() => const [],
      };
    });
  }

  @override
  Widget build(BuildContext context) {
    final popular = _query.trim().isEmpty
        ? [
            for (final name in catalogPopularCityNames)
              ..._results.where((city) => city.name == name),
          ]
        : const <VehicleOption>[];
    return Padding(
      padding: EdgeInsets.only(
        left: AppSpacing.lg,
        right: AppSpacing.lg,
        top: AppSpacing.lg,
        bottom: MediaQuery.of(context).viewInsets.bottom + AppSpacing.lg,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            context.l10n.catalogFilterLocation,
            style: Theme.of(context).textTheme.titleMedium,
          ),
          const SizedBox(height: AppSpacing.sm),
          TextField(
            key: const Key('catalogFilterCitySearchField'),
            controller: _search,
            autofocus: true,
            decoration: InputDecoration(
              isDense: true,
              prefixIcon: const Icon(Icons.search, size: 18),
              hintText: context.l10n.listingOptionSearchHint,
            ),
            onChanged: _onQueryChanged,
          ),
          if (popular.isNotEmpty) ...[
            const SizedBox(height: AppSpacing.sm),
            Wrap(
              spacing: AppSpacing.xs,
              runSpacing: AppSpacing.xs,
              children: [
                for (final city in popular)
                  ActionChip(
                    label: Text(city.name),
                    onPressed: () => Navigator.of(context).pop(city),
                  ),
              ],
            ),
          ],
          const SizedBox(height: AppSpacing.sm),
          SizedBox(
            height: 320,
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _results.isEmpty
                ? Center(child: Text(context.l10n.listingOptionSearchEmpty))
                : GridView.builder(
                    key: const Key('catalogFilterCityResultsGrid'),
                    gridDelegate:
                        const SliverGridDelegateWithFixedCrossAxisCount(
                          crossAxisCount: 2,
                          mainAxisExtent: 44,
                          crossAxisSpacing: AppSpacing.xs,
                          mainAxisSpacing: AppSpacing.xs,
                        ),
                    itemCount: _results.length,
                    itemBuilder: (context, index) {
                      final city = _results[index];
                      return OutlinedButton(
                        onPressed: () => Navigator.of(context).pop(city),
                        child: Text(city.name, overflow: TextOverflow.ellipsis),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }
}
