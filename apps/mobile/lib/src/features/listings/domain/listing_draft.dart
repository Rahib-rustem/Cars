final class ListingDraft {
  const ListingDraft({
    this.listingId,
    this.makeId,
    this.makeName,
    this.modelId,
    this.modelName,
    this.year,
  });

  final int? listingId;
  final String? makeId;
  final String? makeName;
  final String? modelId;
  final String? modelName;
  final int? year;

  bool get isEmpty =>
      listingId == null && makeId == null && modelId == null && year == null;

  ListingDraft copyWith({
    int? listingId,
    String? makeId,
    String? makeName,
    String? modelId,
    String? modelName,
    int? year,
    bool clearModel = false,
  }) {
    return ListingDraft(
      listingId: listingId ?? this.listingId,
      makeId: makeId ?? this.makeId,
      makeName: makeName ?? this.makeName,
      modelId: clearModel ? null : modelId ?? this.modelId,
      modelName: clearModel ? null : modelName ?? this.modelName,
      year: year ?? this.year,
    );
  }

  Map<String, Object?> toJson() => {
    'listingId': listingId,
    'makeId': makeId,
    'makeName': makeName,
    'modelId': modelId,
    'modelName': modelName,
    'year': year,
  };

  factory ListingDraft.fromJson(Map<String, Object?> json) {
    return ListingDraft(
      listingId: json['listingId'] as int?,
      makeId: json['makeId'] as String?,
      makeName: json['makeName'] as String?,
      modelId: json['modelId'] as String?,
      modelName: json['modelName'] as String?,
      year: json['year'] as int?,
    );
  }
}
