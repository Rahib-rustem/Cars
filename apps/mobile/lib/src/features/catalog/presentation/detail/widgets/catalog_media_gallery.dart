import 'dart:ui' as ui;

import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/media/app_network_image.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_media.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/catalog_video_player.dart';

class CatalogMediaGallery extends StatefulWidget {
  const CatalogMediaGallery({
    required this.media,
    this.aspectRatio = 16 / 10,
    this.borderRadius = AppRadii.lg,
    super.key,
  });

  final List<CatalogMedia> media;
  final double aspectRatio;
  final double borderRadius;

  @override
  State<CatalogMediaGallery> createState() => _CatalogMediaGalleryState();
}

class _CatalogMediaGalleryState extends State<CatalogMediaGallery> {
  int _activeIndex = 0;

  @override
  Widget build(BuildContext context) {
    if (widget.media.isEmpty) {
      return AspectRatio(
        aspectRatio: widget.aspectRatio,
        child: const AppNetworkImage(url: null),
      );
    }
    return AspectRatio(
      aspectRatio: widget.aspectRatio,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(widget.borderRadius),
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
                      : _ContainedGalleryPhoto(url: item.url),
                );
              },
            ),
            if (widget.media.length > 1)
              Positioned(
                bottom: AppSpacing.sm,
                left: 0,
                right: 0,
                child: Semantics(
                  label: '${_activeIndex + 1} / ${widget.media.length}',
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: List.generate(
                      widget.media.length,
                      (index) => AnimatedContainer(
                        duration: const Duration(milliseconds: 180),
                        width: index == _activeIndex ? 7 : 5,
                        height: index == _activeIndex ? 7 : 5,
                        margin: const EdgeInsets.symmetric(horizontal: 2.5),
                        decoration: BoxDecoration(
                          color: index == _activeIndex
                              ? Colors.white
                              : Colors.white.withValues(alpha: 0.58),
                          shape: BoxShape.circle,
                          boxShadow: const [
                            BoxShadow(color: Colors.black26, blurRadius: 2),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

/// Preserves the whole photo. Any letterboxed space is filled with a soft,
/// enlarged copy of the same image, matching the web gallery treatment.
class _ContainedGalleryPhoto extends StatelessWidget {
  const _ContainedGalleryPhoto({required this.url});

  final String url;

  @override
  Widget build(BuildContext context) => Stack(
    fit: StackFit.expand,
    children: [
      ClipRect(
        child: ImageFiltered(
          imageFilter: ui.ImageFilter.blur(sigmaX: 18, sigmaY: 18),
          child: Transform.scale(
            scale: 1.1,
            child: AppNetworkImage(url: url, fit: BoxFit.cover),
          ),
        ),
      ),
      ColoredBox(color: Colors.black.withValues(alpha: 0.1)),
      AppNetworkImage(url: url, fit: BoxFit.contain),
    ],
  );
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
