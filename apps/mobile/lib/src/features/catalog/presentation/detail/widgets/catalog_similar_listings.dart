import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_listing.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/catalog_detail_sections.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/catalog_listing_card.dart';

/// Mirrors web's SimilarListings — same make+model first, topped up with
/// same-make listings if fewer than 4, excluding the listing being viewed.
/// Renders nothing at all (not even the section title) when there's
/// nothing to show, same as web returning null.
class CatalogSimilarListings extends StatefulWidget {
  const CatalogSimilarListings({
    required this.detail,
    required this.repository,
    super.key,
  });

  final CatalogDetail detail;
  final CatalogRepository repository;

  @override
  State<CatalogSimilarListings> createState() => _CatalogSimilarListingsState();
}

class _CatalogSimilarListingsState extends State<CatalogSimilarListings> {
  List<CatalogListing> _items = const [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final detail = widget.detail;
    final seen = <int>{detail.id};
    final results = <CatalogListing>[];

    Future<void> add(CatalogFilter filter) async {
      if (results.length >= 4) return;
      final result = await widget.repository.getListings(
        filter: filter,
        size: 8,
      );
      if (result case Success(value: final page)) {
        for (final item in page.items) {
          if (results.length >= 4) break;
          if (!seen.add(item.id)) continue;
          results.add(item);
        }
      }
    }

    if (detail.model.isNotEmpty) {
      await add(CatalogFilter(make: detail.make, model: detail.model));
    }
    if (results.length < 4) {
      await add(CatalogFilter(make: detail.make));
    }
    if (!mounted) return;
    setState(() => _items = results);
  }

  @override
  Widget build(BuildContext context) {
    if (_items.isEmpty) return const SizedBox.shrink();
    return CatalogDetailSection(
      title: context.l10n.catalogSimilarListings,
      child: LayoutBuilder(
        builder: (context, constraints) {
          final columns = constraints.maxWidth >= 700 ? 4 : 2;
          final width =
              (constraints.maxWidth - AppSpacing.sm * (columns - 1)) / columns;
          // Same formula as the main catalog/dealer/favorites grids — see
          // catalogListingCardHeight's doc comment for why a flat constant
          // isn't safe here (the photo grows with cell width, the text
          // below it doesn't).
          final height = catalogListingCardHeight(width);
          return Wrap(
            spacing: AppSpacing.sm,
            runSpacing: AppSpacing.sm,
            children: [
              for (final item in _items)
                SizedBox(
                  width: width,
                  height: height,
                  child: CatalogListingCard(
                    listing: item,
                    onTap: () =>
                        CatalogDetailRoute(listingId: item.id).push(context),
                  ),
                ),
            ],
          );
        },
      ),
    );
  }
}
