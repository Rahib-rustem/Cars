import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/media/app_network_image.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_media.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/catalog_video_player.dart';

class CatalogMediaGallery extends StatefulWidget {
  const CatalogMediaGallery({required this.media, super.key});

  final List<CatalogMedia> media;

  @override
  State<CatalogMediaGallery> createState() => _CatalogMediaGalleryState();
}

class _CatalogMediaGalleryState extends State<CatalogMediaGallery> {
  int _activeIndex = 0;

  @override
  Widget build(BuildContext context) {
    if (widget.media.isEmpty) {
      return const AspectRatio(
        aspectRatio: 16 / 10,
        child: AppNetworkImage(url: null),
      );
    }
    return Column(
      children: [
        AspectRatio(
          aspectRatio: 16 / 10,
          child: ClipRRect(
            borderRadius: BorderRadius.circular(AppRadii.lg),
            child: PageView.builder(
              itemCount: widget.media.length,
              onPageChanged: (index) => setState(() => _activeIndex = index),
              itemBuilder: (context, index) {
                final item = widget.media[index];
                return ColoredBox(
                  color: Colors.black,
                  child: item.type == CatalogMediaType.video
                      ? CatalogVideoPlayer(
                          key: ValueKey(item.id),
                          url: item.url,
                          active: index == _activeIndex,
                        )
                      : AppNetworkImage(url: item.url),
                );
              },
            ),
          ),
        ),
        if (widget.media.length > 1) ...[
          const SizedBox(height: AppSpacing.sm),
          Semantics(
            label: '${_activeIndex + 1} / ${widget.media.length}',
            child: Text('${_activeIndex + 1} / ${widget.media.length}'),
          ),
        ],
      ],
    );
  }
}
