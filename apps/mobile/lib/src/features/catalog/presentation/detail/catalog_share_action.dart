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
    super.key,
  });

  final CatalogDetail detail;
  final CatalogListingLink linkBuilder;
  final ContentSharer sharer;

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
      icon: const Icon(Icons.ios_share_outlined),
    );
  }
}
