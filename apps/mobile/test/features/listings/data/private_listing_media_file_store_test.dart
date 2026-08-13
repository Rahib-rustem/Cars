import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/listings/data/private_listing_media_file_store.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';

void main() {
  test('persists and deletes media only inside the owner directory', () async {
    final root = await Directory.systemTemp.createTemp('listing-media-test-');
    addTearDown(() => root.delete(recursive: true));
    final source = File('${root.path}/source.jpg');
    await source.writeAsBytes([1, 2, 3]);
    final store = PrivateListingMediaFileStore(
      supportDirectory: () async => root,
    );
    final asset = ListingMediaAsset(
      localId: 'photo:1',
      path: source.path,
      filename: 'vehicle.jpg',
      contentType: 'image/jpeg',
      sizeBytes: 3,
      type: ListingMediaType.image,
    );

    final persisted = await store.persist(42, asset);
    expect(persisted.path, contains('/listing_drafts/42/create/media/'));
    expect(await File(persisted.path).readAsBytes(), [1, 2, 3]);

    await store.delete(7, persisted);
    expect(await File(persisted.path).exists(), isTrue);
    await store.delete(42, persisted);
    expect(await File(persisted.path).exists(), isFalse);
  });

  test('clear removes only one owner draft directory', () async {
    final root = await Directory.systemTemp.createTemp('listing-media-test-');
    addTearDown(() => root.delete(recursive: true));
    final store = PrivateListingMediaFileStore(
      supportDirectory: () async => root,
    );
    final owner42 = Directory('${root.path}/listing_drafts/42/create/media');
    final owner7 = Directory('${root.path}/listing_drafts/7/create/media');
    await owner42.create(recursive: true);
    await owner7.create(recursive: true);

    await store.clear(42);

    expect(await owner42.exists(), isFalse);
    expect(await owner7.exists(), isTrue);
  });

  test('keeps create and edit media in separate scopes', () async {
    final root = await Directory.systemTemp.createTemp('listing-media-test-');
    addTearDown(() => root.delete(recursive: true));
    final source = File('${root.path}/source.jpg');
    await source.writeAsBytes([1, 2, 3]);
    final store = PrivateListingMediaFileStore(
      supportDirectory: () async => root,
    );
    final asset = ListingMediaAsset(
      localId: 'photo-1',
      path: source.path,
      filename: 'vehicle.jpg',
      contentType: 'image/jpeg',
      sizeBytes: 3,
      type: ListingMediaType.image,
    );

    final create = await store.persist(42, asset);
    final edit = await store.persist(42, asset, listingId: 7);
    await store.clear(42, listingId: 7);

    expect(await File(create.path).exists(), isTrue);
    expect(await File(edit.path).exists(), isFalse);
  });
}
