enum ListingMediaType { image, video }

enum ListingMediaOrigin { local, existingListing }

final class ListingMediaAsset {
  const ListingMediaAsset({
    required this.localId,
    required this.path,
    required this.filename,
    required this.contentType,
    required this.sizeBytes,
    required this.type,
    this.origin = ListingMediaOrigin.local,
  });

  static const maximumImages = 25;
  static const minimumImages = 3;
  static const maximumVideos = 1;
  static const maximumImageBytes = 10 * 1024 * 1024;
  static const maximumVideoBytes = 200 * 1024 * 1024;

  final String localId;
  final String path;
  final String filename;
  final String contentType;
  final int sizeBytes;
  final ListingMediaType type;
  final ListingMediaOrigin origin;

  bool get hasAllowedType => switch (type) {
    ListingMediaType.image => const {
      'image/jpeg',
      'image/png',
      'image/webp',
    }.contains(contentType),
    ListingMediaType.video => const {
      'video/mp4',
      'video/quicktime',
    }.contains(contentType),
  };

  bool get hasAllowedSize => switch (type) {
    ListingMediaType.image => sizeBytes > 0 && sizeBytes <= maximumImageBytes,
    ListingMediaType.video => sizeBytes > 0 && sizeBytes <= maximumVideoBytes,
  };

  Map<String, Object?> toJson() => {
    'localId': localId,
    'path': path,
    'filename': filename,
    'contentType': contentType,
    'sizeBytes': sizeBytes,
    'type': type.name,
    'origin': origin.name,
  };

  factory ListingMediaAsset.fromJson(Map<String, Object?> json) =>
      ListingMediaAsset(
        localId: json['localId'] as String,
        path: json['path'] as String,
        filename: json['filename'] as String,
        contentType: json['contentType'] as String,
        sizeBytes: json['sizeBytes'] as int,
        type: ListingMediaType.values.byName(json['type'] as String),
        origin: ListingMediaOrigin.values.byName(
          json['origin'] as String? ?? ListingMediaOrigin.local.name,
        ),
      );
}
