/// One smart-search suggestion — either a make (`model` null) or a make+model
/// combo, always backed by real, currently-active listings (`count` is the
/// real match count, never estimated). Mirrors the web app's SearchSuggestion
/// (apps/public), minus the web-only `path` field — mobile navigates straight
/// into [CatalogFilter] instead of a URL. Named `SearchMatch`, not
/// `SearchSuggestion`, to stay distinct from the generated API model of that
/// name (avtoline_mobile_api) — same convention as VehicleMakeResponse (api)
/// vs VehicleOption (domain).
final class SearchMatch {
  const SearchMatch({
    required this.make,
    this.model,
    required this.label,
    required this.count,
  });

  final String make;
  final String? model;
  final String label;
  final int count;
}
