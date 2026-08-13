final class CatalogFilter {
  const CatalogFilter({
    this.make,
    this.model,
    this.yearMin,
    this.yearMax,
    this.priceMin,
    this.priceMax,
  });

  final String? make;
  final String? model;
  final int? yearMin;
  final int? yearMax;
  final num? priceMin;
  final num? priceMax;

  bool get isEmpty => activeValues.isEmpty;

  int get activeCount => activeValues.length;

  List<String> get activeValues => [
    ?make,
    ?model,
    if (yearMin != null) '$yearMin+',
    if (yearMax != null) '≤ $yearMax',
    if (priceMin != null) '$priceMin+',
    if (priceMax != null) '≤ $priceMax',
  ];
}
