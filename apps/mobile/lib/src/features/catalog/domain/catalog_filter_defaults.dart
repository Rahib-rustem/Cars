/// Fallback popular makes if grouped API is unavailable — mirrors web
/// `POPULAR_MAKES_FALLBACK` in `carFilterUtils.ts`.
const catalogPopularMakeNamesFallback = [
  'Mercedes',
  'BMW',
  'Toyota',
  'Hyundai',
  'Kia',
  'Chevrolet',
  'Volkswagen',
  'Lexus',
  'Audi',
  'Ford',
];

const catalogYearListFloor = 1970;

List<int> catalogYearOptions() {
  final ceiling = DateTime.now().year + 1;
  return [
    for (var year = ceiling; year >= catalogYearListFloor; year--) year,
  ];
}
