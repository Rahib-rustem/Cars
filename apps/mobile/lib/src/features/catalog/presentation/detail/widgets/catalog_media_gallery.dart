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
    return AspectRatio(
      aspectRatio: 16 / 10,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppRadii.lg),
        child: Stack(
          children: [
            PageView.builder(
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
            if (widget.media.length > 1)
              Positioned(
                bottom: AppSpacing.sm,
                right: AppSpacing.sm,
                child: Semantics(
                  label: '${_activeIndex + 1} / ${widget.media.length}',
                  child: GalleryOverlayPill(
                    label: '${_activeIndex + 1} / ${widget.media.length}',
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

/// Small dark pill overlaid on a photo — used for the "current / total"
/// counter here, and reused above the gallery for the view-count/published
/// overlay so both read as one consistent visual language.
class GalleryOverlayPill extends StatelessWidget {
  const GalleryOverlayPill({required this.label, this.icon, super.key});

  final String label;
  final IconData? icon;

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: BoxDecoration(
      color: Colors.black.withValues(alpha: 0.6),
      borderRadius: BorderRadius.circular(AppRadii.pill),
    ),
    child: Padding(
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.sm,
        vertical: AppSpacing.xxs,
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 12, color: Colors.white),
            const SizedBox(width: AppSpacing.xxs),
          ],
          Text(
            label,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 12,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    ),
  );
}
