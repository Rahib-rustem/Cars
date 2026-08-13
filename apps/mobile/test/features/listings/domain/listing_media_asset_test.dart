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
}
