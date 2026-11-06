import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/features/dashboard/domain/listing_stats.dart';

/// `null` stays `null` (a buyer's own listings carry no stats).
ListingStatsTotals? mapStatsTotals(StatsTotals? source) => source == null
    ? null
    : ListingStatsTotals(
        views: source.views ?? 0,
        phoneReveals: source.phoneReveals ?? 0,
        favorites: source.favorites ?? 0,
        inquiries: source.inquiries ?? 0,
      );
