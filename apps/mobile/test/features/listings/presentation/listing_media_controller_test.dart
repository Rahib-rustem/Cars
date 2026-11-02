import 'dart:async';

import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_draft_item.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_uploader.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_media_controller.dart';

void main() {
  test('rejects duplicate, invalid MIME, and oversized assets', () {
    final controller = ListingMediaController(_Uploader());
    final image = _asset('1');
    expect(controller.add(image), isNull);
    expect(controller.add(image), ListingMediaAddFailure.duplicate);
    expect(
      controller.add(_asset('2', contentType: 'image/gif')),
      ListingMediaAddFailure.unsupportedType,
    );
    expect(
      controller.add(
        _asset('3', size: ListingMediaAsset.maximumImageBytes + 1),
      ),
      ListingMediaAddFailure.tooLarge,
    );
  });

  test('rejects a video outside the probed [min, maxRawVideoSecondsBeforeTrim] window', () {
    final controller = ListingMediaController(_Uploader());
    expect(
      controller.add(_video('v1', durationSeconds: null)),
      ListingMediaAddFailure.badDuration,
      reason: 'a failed probe must not silently pass through',
    );
    expect(
      controller.add(
        _video('v2', durationSeconds: ListingMediaAsset.minVideoSeconds - 1),
      ),
      ListingMediaAddFailure.badDuration,
    );
    expect(
      controller.add(
        _video(
          'v3',
          durationSeconds: ListingMediaAsset.maxRawVideoSecondsBeforeTrim + 1,
        ),
      ),
      ListingMediaAddFailure.badDuration,
    );
    // Between maxVideoSeconds and the raw ceiling is still accepted here —
    // that's exactly the range the trim screen exists to narrow down.
    expect(controller.add(_video('v4', durationSeconds: 300)), isNull);
  });

  test('rejects a re-picked photo at a brand new path when its content '
      'hash matches an already-added one', () {
    final controller = ListingMediaController(_Uploader());
    // Same simulated file content, different path — exactly what
    // image_picker hands back for a re-pick of the same gallery photo
    // (a fresh temp copy every time, never the same path twice).
    expect(controller.add(_asset('1', contentHash: 'abc')), isNull);
    expect(
      controller.add(_asset('2', contentHash: 'abc')),
      ListingMediaAddFailure.duplicate,
    );
    expect(
      controller.add(_asset('3', contentHash: 'different')),
      isNull,
      reason: 'a genuinely different photo is never blocked',
    );
  });

  test(
    'reports progress, supports retry, and discards removed upload',
    () async {
      final uploader = _Uploader(failFirst: true);
      final controller = ListingMediaController(uploader)..add(_asset('1'));

      await controller.upload('1');
      expect(controller.items.single.status, ListingMediaUploadStatus.failed);
      await controller.upload('1');
      expect(controller.items.single.status, ListingMediaUploadStatus.uploaded);
      expect(controller.items.single.progress, 1);

      await controller.remove('1');
      expect(uploader.discarded, ['https://media/1.jpg']);
    },
  );

  test('cancelled upload cannot transition to uploaded', () async {
    final uploader = _Uploader(waitForCancel: true);
    final controller = ListingMediaController(uploader)..add(_asset('1'));
    final upload = controller.upload('1');
    await Future<void>.delayed(Duration.zero);

    controller.cancel('1');
    await upload;

    expect(controller.items.single.status, ListingMediaUploadStatus.cancelled);
  });

  test('restores confirmed uploads and queues interrupted uploads', () {
    final controller = ListingMediaController(_Uploader());
    controller.restore([
      ListingMediaDraftItem(
        asset: _asset('1'),
        publicUrl: 'https://media/1.jpg',
      ),
      ListingMediaDraftItem(asset: _asset('2')),
    ]);

    expect(controller.items.first.status, ListingMediaUploadStatus.uploaded);
    expect(controller.items.last.status, ListingMediaUploadStatus.queued);
  });

  test(
    'a reopened draft whose upload the server swept goes back to queued; the rest stay uploaded',
    () async {
      final uploader = _Uploader(gone: {'https://media/1.jpg'});
      final controller = ListingMediaController(uploader);
      controller.restore([
        ListingMediaDraftItem(asset: _asset('1'), publicUrl: 'https://media/1.jpg'),
        ListingMediaDraftItem(asset: _asset('2'), publicUrl: 'https://media/2.jpg'),
        ListingMediaDraftItem(asset: _asset('3')),
      ]);

      await controller.verifyRestoredUploads();

      expect(controller.items[0].status, ListingMediaUploadStatus.queued);
      expect(controller.items[0].uploaded, isNull);
      expect(controller.items[1].status, ListingMediaUploadStatus.uploaded);
      expect(controller.items[2].status, ListingMediaUploadStatus.queued);
      expect(uploader.checked, ['https://media/1.jpg', 'https://media/2.jpg']);
      expect(controller.readyForSubmitWithMinimum(1), isFalse);
    },
  );

  test('a listing\'s existing media is never checked on restore', () async {
    final uploader = _Uploader(gone: {'https://media/1.jpg'});
    final controller = ListingMediaController(uploader);
    controller.restore([
      ListingMediaDraftItem(
        asset: ListingMediaAsset(
          localId: 'existing-1',
          path: '',
          filename: '1.jpg',
          contentType: 'image/jpeg',
          sizeBytes: 1,
          type: ListingMediaType.image,
          origin: ListingMediaOrigin.existingListing,
        ),
        publicUrl: 'https://media/1.jpg',
      ),
    ]);

    await controller.verifyRestoredUploads();

    expect(uploader.checked, isEmpty);
    expect(controller.items.single.status, ListingMediaUploadStatus.uploaded);
  });

  test(
    'removing existing listing media defers deletion until update',
    () async {
      final uploader = _Uploader();
      final controller = ListingMediaController(uploader);
      controller.restore([
        ListingMediaDraftItem(
          asset: ListingMediaAsset(
            localId: 'existing-1',
            path: '',
            filename: '1.jpg',
            contentType: 'image/jpeg',
            sizeBytes: 1,
            type: ListingMediaType.image,
            origin: ListingMediaOrigin.existingListing,
          ),
          publicUrl: 'https://media/1.jpg',
        ),
      ]);

      await controller.remove('existing-1');

      expect(uploader.discarded, isEmpty);
    },
  );
}

ListingMediaAsset _asset(
  String id, {
  String contentType = 'image/jpeg',
  int size = 1024,
  String? contentHash,
}) => ListingMediaAsset(
  localId: id,
  path: '/$id.jpg',
  filename: '$id.jpg',
  contentType: contentType,
  sizeBytes: size,
  type: ListingMediaType.image,
  contentHash: contentHash,
);

ListingMediaAsset _video(String id, {double? durationSeconds}) =>
    ListingMediaAsset(
      localId: id,
      path: '/$id.mp4',
      filename: '$id.mp4',
      contentType: 'video/mp4',
      sizeBytes: 1024,
      type: ListingMediaType.video,
      durationSeconds: durationSeconds,
    );

final class _Uploader implements ListingMediaUploader {
  _Uploader({
    this.failFirst = false,
    this.waitForCancel = false,
    this.gone = const {},
  });

  final bool failFirst;
  final bool waitForCancel;
  final Set<String> gone;
  var attempts = 0;
  final discarded = <String>[];
  final checked = <String>[];

  @override
  Future<void> discard(String publicUrl) async => discarded.add(publicUrl);

  @override
  Future<bool> isStored(String publicUrl) async {
    checked.add(publicUrl);
    return !gone.contains(publicUrl);
  }

  @override
  Future<UploadedListingMedia> upload(
    ListingMediaAsset asset, {
    required void Function(double progress) onProgress,
    required ListingUploadCancellation cancellation,
  }) async {
    attempts++;
    onProgress(.5);
    if (waitForCancel) {
      final completer = Completer<void>();
      cancellation.attach(completer.complete);
      await completer.future;
      throw StateError('cancelled');
    }
    if (failFirst && attempts == 1) throw StateError('network');
    return UploadedListingMedia(
      publicUrl: 'https://media/${asset.localId}.jpg',
    );
  }
}
