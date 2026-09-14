import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/core/platform/content_sharer.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_listing_link.dart';

class CatalogShareAction extends StatelessWidget {
  const CatalogShareAction({
    required this.detail,
    required this.linkBuilder,
    required this.sharer,
    this.compact = false,
    super.key,
  });

  final CatalogDetail detail;
  final CatalogListingLink linkBuilder;
  final ContentSharer sharer;
  final bool compact;

  Future<void> _share(BuildContext context) async {
    final shared = await sharer.share(
      title: detail.title,
      uri: linkBuilder.forDetail(detail),
    );
    if (!shared && context.mounted) {
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text(context.l10n.detailShareError)));
    }
  }

  @override
  Widget build(BuildContext context) {
    return IconButton(
      tooltip: context.l10n.detailShare,
      onPressed: () => _share(context),
      iconSize: compact ? 14 : null,
      style: compact
          ? IconButton.styleFrom(
              minimumSize: const Size.square(26),
              padding: EdgeInsets.zero,
              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
            )
          : null,
      // Connected-nodes share glyph — matches the web listing detail's share icon.
      icon: const Icon(Icons.share_outlined),
    );
  }
}
