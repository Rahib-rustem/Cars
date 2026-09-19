const catalogYearListFloor = 1970;

List<int> catalogYearOptions() {
  final ceiling = DateTime.now().year + 1;
  return [for (var year = ceiling; year >= catalogYearListFloor; year--) year];
}
