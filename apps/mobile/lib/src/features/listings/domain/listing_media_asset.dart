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
    this.contentHash,
    this.durationSeconds,
    this.trimStartSeconds,
    this.trimEndSeconds,
  });

  static const maximumImages = 25;
  static const minimumImages = 3;
  static const maximumVideos = 1;
  static const maximumImageBytes = 10 * 1024 * 1024;
  static const maximumVideoBytes = 200 * 1024 * 1024;

  /// Keep in sync with backend ListingMediaLimits / web's LISTING_MEDIA —
  /// see MediaService.resolveVideoTrim for the server-side mirror of this
  /// exact [minVideoSeconds, maxVideoSeconds, maxRawVideoSecondsBeforeTrim]
  /// window.
  static const minVideoSeconds = 5.0;
  static const maxVideoSeconds = 90.0;
  static const maxRawVideoSecondsBeforeTrim = 600.0;

  final String localId;
  final String path;
  final String filename;
  final String contentType;
  final int sizeBytes;
  final ListingMediaType type;
  final ListingMediaOrigin origin;

  /// A hash of the file's actual bytes, when known — an `image_picker`
  /// re-pick of the exact same photo lands at a brand new temp path every
  /// time (the OS never reuses one), so comparing by [path] alone lets
  /// the same photo be "added" repeatedly and show up duplicated in the
  /// grid. Comparing this instead catches that case; `null` for assets
  /// where hashing wasn't done (e.g. video — too large to hash cheaply).
  final String? contentHash;

  /// Real duration read once via `video_player` right after picking — null
  /// for images. Lets the trim screen open without re-probing, same as
  /// web caching the duration `validateListingVideoFile` already read.
  final double? durationSeconds;

  /// Set only once the user has confirmed a genuine sub-range in the trim
  /// screen (null for a confirmed full-range selection, which uploads the
  /// untouched source — see ListingMediaCoordinator.confirmTrim). Images
  /// never set these.
  final double? trimStartSeconds;
  final double? trimEndSeconds;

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

  /// Images are never duration-checked. A video must fall within
  /// [minVideoSeconds, maxRawVideoSecondsBeforeTrim] — anything longer
  /// isn't a realistic listing clip even with trimming, anything shorter
  /// is rejected outright, same two absolute edges the backend enforces.
  /// A duration between maxVideoSeconds and that ceiling is still allowed
  /// here: that's exactly the range the trim screen exists to narrow down.
  bool get hasAllowedDuration => switch (type) {
    ListingMediaType.image => true,
    ListingMediaType.video =>
      durationSeconds != null &&
          durationSeconds! >= minVideoSeconds &&
          durationSeconds! <= maxRawVideoSecondsBeforeTrim,
  };

  ListingMediaAsset copyWithTrim({
    required double durationSeconds,
    double? trimStartSeconds,
    double? trimEndSeconds,
  }) => ListingMediaAsset(
    localId: localId,
    path: path,
    filename: filename,
    contentType: contentType,
    sizeBytes: sizeBytes,
    type: type,
    origin: origin,
    contentHash: contentHash,
    durationSeconds: durationSeconds,
    trimStartSeconds: trimStartSeconds,
    trimEndSeconds: trimEndSeconds,
  );

  Map<String, Object?> toJson() => {
    'localId': localId,
    'path': path,
    'filename': filename,
    'contentType': contentType,
    'sizeBytes': sizeBytes,
    'type': type.name,
    'origin': origin.name,
    if (contentHash != null) 'contentHash': contentHash,
    if (durationSeconds != null) 'durationSeconds': durationSeconds,
    if (trimStartSeconds != null) 'trimStartSeconds': trimStartSeconds,
    if (trimEndSeconds != null) 'trimEndSeconds': trimEndSeconds,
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
        contentHash: json['contentHash'] as String?,
        durationSeconds: (json['durationSeconds'] as num?)?.toDouble(),
        trimStartSeconds: (json['trimStartSeconds'] as num?)?.toDouble(),
        trimEndSeconds: (json['trimEndSeconds'] as num?)?.toDouble(),
      );
}
