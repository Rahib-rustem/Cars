/// Market/equipment/condition facts about the car — web's "Bazar",
/// "Avadanlıq" and "Avtomobilin vəziyyəti" cards, shown right after the
/// vehicle spec fields and before media.
final class ListingVehicleDisclosure {
  const ListingVehicleDisclosure({
    this.marketId,
    this.marketName,
    this.extraIds = const [],
    this.hasHit = false,
    this.painted = false,
    this.forParts = false,
    this.vin = '',
  });

  static final _vinPattern = RegExp(r'^[A-HJ-NPR-Z0-9]{17}$');

  final String? marketId;
  final String? marketName;
  final List<String> extraIds;
  final bool hasHit;
  final bool painted;
  final bool forParts;
  final String vin;

  /// Empty is fine (VIN is optional); non-empty must match the 17-char
  /// VIN alphabet (no I/O/Q), same rule web enforces.
  bool get isVinValid => vin.isEmpty || _vinPattern.hasMatch(vin);

  ListingVehicleDisclosure copyWith({
    String? marketId,
    String? marketName,
    List<String>? extraIds,
    bool? hasHit,
    bool? painted,
    bool? forParts,
    String? vin,
    bool clearMarket = false,
  }) => ListingVehicleDisclosure(
    marketId: clearMarket ? null : marketId ?? this.marketId,
    marketName: clearMarket ? null : marketName ?? this.marketName,
    extraIds: extraIds ?? this.extraIds,
    hasHit: hasHit ?? this.hasHit,
    painted: painted ?? this.painted,
    forParts: forParts ?? this.forParts,
    vin: vin ?? this.vin,
  );

  ListingVehicleDisclosure toggleExtra(String id) => copyWith(
    extraIds: extraIds.contains(id)
        ? extraIds.where((value) => value != id).toList()
        : [...extraIds, id],
  );

  Map<String, Object?> toJson() => {
    'marketId': marketId,
    'marketName': marketName,
    'extraIds': extraIds,
    'hasHit': hasHit,
    'painted': painted,
    'forParts': forParts,
    'vin': vin,
  };

  factory ListingVehicleDisclosure.fromJson(Map<String, Object?> json) =>
      ListingVehicleDisclosure(
        marketId: json['marketId'] as String?,
        marketName: json['marketName'] as String?,
        extraIds: switch (json['extraIds']) {
          final List<Object?> values => values.whereType<String>().toList(),
          _ => const [],
        },
        hasHit: json['hasHit'] as bool? ?? false,
        painted: json['painted'] as bool? ?? false,
        forParts: json['forParts'] as bool? ?? false,
        vin: json['vin'] as String? ?? '',
      );
}
