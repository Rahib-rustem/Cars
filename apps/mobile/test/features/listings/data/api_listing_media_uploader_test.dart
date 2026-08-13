import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/listings/data/api_listing_media_uploader.dart';

void main() {
  test('upload retry key is stable, opaque, and API-valid', () {
    final first = listingUploadKey('owner:42:/private/image.jpg:1024');
    final retry = listingUploadKey('owner:42:/private/image.jpg:1024');

    expect(first, retry);
    expect(first, hasLength(64));
    expect(first, matches(RegExp(r'^[a-f0-9]{64}$')));
    expect(listingUploadKey('owner:42:/private/other.jpg:1024'), isNot(first));
  });
}
