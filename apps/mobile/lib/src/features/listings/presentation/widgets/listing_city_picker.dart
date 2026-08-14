import 'dart:async';

import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_form_controller.dart';

/// Same shortlist web shows above the search results while the query is
/// empty (`POPULAR_CITIES` in `carFilterUtils.ts`), cross-referenced by
/// name against whatever the backend actually returns.
const _popularCityNames = [
  'Bakı',
  'Gəncə',
  'Sumqayıt',
  'Mingəçevir',
  'Şirvan',
  'Naxçıvan',
];

/// Web's `CityGridPicker` — a button showing the selected city (or a
/// placeholder) that opens a searchable sheet: popular cities as chips
/// while the search box is empty, and a grid of (possibly filtered)
/// results underneath, always.
class ListingCityPicker extends StatelessWidget {
  const ListingCityPicker({required this.controller, super.key});

  final ListingFormController controller;

  @override
  Widget build(BuildContext context) {
    final location = controller.draft.contact.location;
    final hasValue = location.trim().isNotEmpty;
    return InkWell(
      key: const Key('listingLocationField'),
      borderRadius: BorderRadius.circular(AppRadii.md),
      onTap: () => _openPicker(context),
      child: InputDecorator(
        decoration: InputDecoration(labelText: context.l10n.listingLocation),
        child: Row(
          children: [
            Expanded(
              child: Text(
                hasValue ? location : context.l10n.listingLocationPlaceholder,
                overflow: TextOverflow.ellipsis,
                style: hasValue
                    ? null
                    : Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: AppColors.mutedInk,
                      ),
              ),
            ),
            const Icon(Icons.expand_more, size: 20, color: AppColors.mutedInk),
          ],
        ),
      ),
    );
  }

  Future<void> _openPicker(BuildContext context) async {
    final selected = await showModalBottomSheet<ListingCatalogOption>(
      context: context,
      isScrollControlled: true,
      builder: (context) => _CitySheet(controller: controller),
    );
    if (selected != null) {
      await controller.selectLocation(selected);
    }
  }
}

class _CitySheet extends StatefulWidget {
  const _CitySheet({required this.controller});

  final ListingFormController controller;

  @override
  State<_CitySheet> createState() => _CitySheetState();
}

class _CitySheetState extends State<_CitySheet> {
  final _search = TextEditingController();
  Timer? _debounce;
  var _query = '';
  var _loading = true;
  List<ListingCatalogOption> _results = const [];

  @override
  void initState() {
    super.initState();
    _fetch('');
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
    final result = await widget.controller.searchCities(query);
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
            for (final name in _popularCityNames)
              ..._results.where((city) => city.name == name),
          ]
        : const <ListingCatalogOption>[];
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
            context.l10n.listingLocation,
            style: Theme.of(context).textTheme.titleMedium,
          ),
          const SizedBox(height: AppSpacing.sm),
          TextField(
            key: const Key('listingLocationSearchField'),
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
                    key: const Key('listingLocationResultsGrid'),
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
