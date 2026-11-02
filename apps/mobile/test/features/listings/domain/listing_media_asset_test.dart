import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';

void main() {
  test('matches backend image MIME and size limits', () {
    const valid = ListingMediaAsset(
      localId: '1',
      path: '/photo.jpg',
      filename: 'photo.jpg',
      contentType: 'image/jpeg',
      sizeBytes: ListingMediaAsset.maximumImageBytes,
      type: ListingMediaType.image,
    );
    expect(valid.hasAllowedType, isTrue);
    expect(valid.hasAllowedSize, isTrue);
    expect(
      ListingMediaAsset(
        localId: '2',
        path: '/photo.heic',
        filename: 'photo.heic',
        contentType: 'image/heic',
        sizeBytes: 1024,
        type: ListingMediaType.image,
      ).hasAllowedType,
      isFalse,
    );
  });

  test('matches backend video MIME and size limits', () {
    expect(
      const ListingMediaAsset(
        localId: '3',
        path: '/video.mov',
        filename: 'video.mov',
        contentType: 'video/quicktime',
        sizeBytes: ListingMediaAsset.maximumVideoBytes + 1,
        type: ListingMediaType.video,
      ).hasAllowedSize,
      isFalse,
    );
  });

  ListingMediaAsset video({double? durationSeconds}) => ListingMediaAsset(
    localId: 'v',
    path: '/video.mp4',
    filename: 'video.mp4',
    contentType: 'video/mp4',
    sizeBytes: 1024,
    type: ListingMediaType.video,
    durationSeconds: durationSeconds,
  );

  test('images are never duration-checked', () {
    const image = ListingMediaAsset(
      localId: '1',
      path: '/photo.jpg',
      filename: 'photo.jpg',
      contentType: 'image/jpeg',
      sizeBytes: 1024,
      type: ListingMediaType.image,
    );
    expect(image.hasAllowedDuration, isTrue);
  });

  test('a video with no probed duration is rejected, not silently let through', () {
    expect(video(durationSeconds: null).hasAllowedDuration, isFalse);
  });

  test('matches backend [minVideoSeconds, maxRawVideoSecondsBeforeTrim] window', () {
    expect(
      video(durationSeconds: ListingMediaAsset.minVideoSeconds - 1).hasAllowedDuration,
      isFalse,
      reason: 'shorter than minVideoSeconds',
    );
    expect(
      video(durationSeconds: ListingMediaAsset.minVideoSeconds).hasAllowedDuration,
      isTrue,
    );
    // Between maxVideoSeconds and the raw ceiling: still allowed here — this
    // is exactly the range the trim screen exists to narrow down, same as
    // backend MediaService.resolveVideoTrim.
    expect(video(durationSeconds: 300).hasAllowedDuration, isTrue);
    expect(
      video(
        durationSeconds: ListingMediaAsset.maxRawVideoSecondsBeforeTrim,
      ).hasAllowedDuration,
      isTrue,
    );
    expect(
      video(
        durationSeconds: ListingMediaAsset.maxRawVideoSecondsBeforeTrim + 1,
      ).hasAllowedDuration,
      isFalse,
      reason: 'longer than maxRawVideoSecondsBeforeTrim even with trimming',
    );
  });

  test('copyWithTrim carries the chosen range forward, leaving everything else unchanged', () {
    final original = video(durationSeconds: 120);
    final trimmed = original.copyWithTrim(
      durationSeconds: 120,
      trimStartSeconds: 10,
      trimEndSeconds: 70,
    );
    expect(trimmed.localId, original.localId);
    expect(trimmed.path, original.path);
    expect(trimmed.trimStartSeconds, 10);
    expect(trimmed.trimEndSeconds, 70);
  });

  test('round-trips duration and trim range through JSON, same as every other field', () {
    final original = video(durationSeconds: 120).copyWithTrim(
      durationSeconds: 120,
      trimStartSeconds: 10,
      trimEndSeconds: 70,
    );
    final restored = ListingMediaAsset.fromJson(original.toJson());
    expect(restored.durationSeconds, 120);
    expect(restored.trimStartSeconds, 10);
    expect(restored.trimEndSeconds, 70);
  });
}
