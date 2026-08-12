import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/core/media/media_cache.dart';

class AppNetworkImage extends StatelessWidget {
  const AppNetworkImage({
    required this.url,
    this.fit = BoxFit.cover,
    this.memoryWidth = 1200,
    this.placeholder,
    super.key,
  });

  final String? url;
  final BoxFit fit;
  final int memoryWidth;
  final Widget? placeholder;

  @override
  Widget build(BuildContext context) {
    final fallback =
        placeholder ??
        ColoredBox(
          color: Theme.of(context).colorScheme.surfaceContainerHighest,
          child: const Center(
            child: Icon(Icons.directions_car_outlined, size: 40),
          ),
        );
    if (url == null || url!.isEmpty) return fallback;
    return CachedNetworkImage(
      imageUrl: url!,
      cacheManager: MediaCache.images,
      memCacheWidth: memoryWidth,
      fit: fit,
      fadeInDuration: const Duration(milliseconds: 180),
      placeholder: (context, url) => fallback,
      errorWidget: (context, url, error) => fallback,
    );
  }
}
