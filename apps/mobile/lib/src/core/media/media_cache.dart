import 'package:flutter_cache_manager/flutter_cache_manager.dart';

abstract final class MediaCache {
  static final images = CacheManager(
    Config(
      'avtoline_listing_images_v1',
      stalePeriod: const Duration(days: 14),
      maxNrOfCacheObjects: 180,
    ),
  );
}
