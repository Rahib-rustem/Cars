import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';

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
    bool clearMake = false,
    bool clearModel = false,
    bool clearYear = false,
  }) {
    return ListingDraft(
      listingId: listingId ?? this.listingId,
      makeId: clearMake ? null : makeId ?? this.makeId,
      makeName: clearMake ? null : makeName ?? this.makeName,
      modelId: clearMake || clearModel ? null : modelId ?? this.modelId,
      modelName: clearMake || clearModel ? null : modelName ?? this.modelName,
      year: clearYear ? null : year ?? this.year,
    );
  }

  ListingDraft selectMake(ListingCatalogOption? option) => copyWith(
    makeId: option?.id,
    makeName: option?.name,
    clearMake: option == null,
    clearModel: true,
  );

  ListingDraft selectModel(ListingCatalogOption? option) => copyWith(
    modelId: option?.id,
    modelName: option?.name,
    clearModel: option == null,
  );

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
