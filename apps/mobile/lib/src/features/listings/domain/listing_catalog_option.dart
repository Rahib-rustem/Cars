final class ListingCatalogOption {
  const ListingCatalogOption({
    required this.id,
    required this.name,
    this.logoUrl,
    this.hex,
    this.iconUrl,
    this.photoUrl,
    this.featured = false,
    this.engineCapacityLiters,
    this.powerHp,
    this.doors,
    this.seats,
    this.seatsOptions = const [],
    this.memberModels = const [],
  });

  final String id;
  final String name;

  /// Brand logo, when the option is a vehicle make.
  final String? logoUrl;

  /// Swatch color, when the option is a paint color (e.g. `#1A1A1A`).
  final String? hex;

  /// Small icon, when the option is a body type / category.
  final String? iconUrl;

  /// A real photo of this specific generation, when the option is a
  /// vehicle generation.
  final String? photoUrl;

  /// A make marked "popular", or a model marked "suggested" by the
  /// backend — the subset a curated picker (see [ListingOptionGrid])
  /// shows by default, before "show all" is tapped.
  final bool featured;

  /// The picked trim's own engine size (litres), when the option is a
  /// vehicle modification — matches web's `mod.engineCapacityLiters`,
  /// used to auto-fill the free-entry engine-size field the moment a
  /// modification with real data is chosen, instead of leaving it for the
  /// user to type by hand.
  final double? engineCapacityLiters;

  /// The picked trim's own horsepower, when the option is a vehicle
  /// modification — matches web's `mod.powerHp`, same auto-fill role as
  /// [engineCapacityLiters].
  final int? powerHp;

  /// The picked trim's own door count, when the option is a vehicle
  /// modification — matches web's `mod.doors`. Never shown as its own
  /// field (web doesn't either); it only ever reaches the backend via
  /// this auto-fill.
  final int? doors;

  /// The picked trim's own seat count, when the option is a vehicle
  /// modification — matches web's `mod.seats`, same auto-fill role as
  /// [doors]. Also doubles as a plain option (id/name = the seat count,
  /// no modification data attached) for the manual seats picker.
  final int? seats;

  /// Every seat count the source offers for this modification (sorted) —
  /// matches web's `mod.seatsOptions` (Palisade 3.5: 7 or 8). Empty for
  /// any other option kind, and for older catalog rows that only carry
  /// [seats].
  final List<int> seatsOptions;

  /// A model group's own models (C-Class → «C 300 4MATIC», …), so a search
  /// typed as the car's own model name still finds the group it is offered
  /// as — before 2026-11-16 «C 300» found nothing. Empty for anything else.
  final List<String> memberModels;

  /// The first of [memberModels] matching [query] when the option's own
  /// name does not — what the grid names under the group while searching.
  String? memberMatching(String query) {
    final q = query.trim().toLowerCase();
    if (q.isEmpty || name.toLowerCase().contains(q)) return null;
    for (final member in memberModels) {
      if (member.toLowerCase().contains(q)) return member;
    }
    return null;
  }

  /// Seat counts a seller can pick once this modification is chosen:
  /// [seatsOptions], else the single [seats], else none — web's
  /// `modificationSeatChoices`.
  List<int> get seatChoices => seatsOptions.isNotEmpty
      ? seatsOptions
      : (seats != null ? [seats!] : const []);

  @override
  bool operator ==(Object other) =>
      other is ListingCatalogOption &&
      other.id == id &&
      other.name == name &&
      other.logoUrl == logoUrl &&
      other.hex == hex &&
      other.iconUrl == iconUrl &&
      other.photoUrl == photoUrl &&
      other.featured == featured &&
      other.engineCapacityLiters == engineCapacityLiters &&
      other.powerHp == powerHp &&
      other.doors == doors &&
      other.seats == seats &&
      _sameInts(other.seatsOptions, seatsOptions) &&
      _sameStrings(other.memberModels, memberModels);

  @override
  int get hashCode => Object.hash(
    id,
    name,
    logoUrl,
    hex,
    iconUrl,
    photoUrl,
    featured,
    engineCapacityLiters,
    Object.hash(
      powerHp,
      doors,
      seats,
      Object.hashAll(seatsOptions),
      Object.hashAll(memberModels),
    ),
  );
}

bool _sameInts(List<int> a, List<int> b) {
  if (a.length != b.length) return false;
  for (var i = 0; i < a.length; i++) {
    if (a[i] != b[i]) return false;
  }
  return true;
}

bool _sameStrings(List<String> a, List<String> b) {
  if (a.length != b.length) return false;
  for (var i = 0; i < a.length; i++) {
    if (a[i] != b[i]) return false;
  }
  return true;
}
