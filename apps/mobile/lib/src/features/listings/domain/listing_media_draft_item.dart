import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';

final class ListingMediaDraftItem {
  const ListingMediaDraftItem({
    required this.asset,
    this.publicUrl,
    this.width,
    this.height,
  });

  final ListingMediaAsset asset;
  final String? publicUrl;
  final int? width;
  final int? height;

  Map<String, Object?> toJson() => {
    'asset': asset.toJson(),
    'publicUrl': publicUrl,
    'width': width,
    'height': height,
  };

  factory ListingMediaDraftItem.fromJson(Map<String, Object?> json) =>
      ListingMediaDraftItem(
        asset: ListingMediaAsset.fromJson(
          json['asset'] as Map<String, Object?>,
        ),
        publicUrl: json['publicUrl'] as String?,
        width: json['width'] as int?,
        height: json['height'] as int?,
      );
}
