import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_draft_item.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_uploader.dart';

enum ListingMediaUploadStatus { queued, uploading, uploaded, failed, cancelled }

enum ListingMediaAddFailure {
  duplicate,
  unsupportedType,
  tooLarge,
  tooManyImages,
  tooManyVideos,
  badDuration,
}

/// Why an upload failed: the server's error code (`media.image_blurry`, …) and its params
/// (`media.image_dimensions` carries width/height/min/max), or `network.unavailable` /
/// `unexpected`. Before 2026-11-02 the reason was dropped and the tile only turned red
/// (MEDIA-MOB-020, UPLOAD-INVENTORY INV-014).
final class ListingMediaFailure {
  const ListingMediaFailure({required this.code, this.params = const {}});

  factory ListingMediaFailure.from(Object error) {
    final failure = const FailureMapper().from(error);
    var params = const <String, Object?>{};
    if (error is DioException) {
      if (error.response?.data case {
        'params': final Map<dynamic, dynamic> raw,
      }) {
        params = raw.map((key, value) => MapEntry('$key', value));
      }
    }
    return ListingMediaFailure(code: failure.code, params: params);
  }

  final String code;
  final Map<String, Object?> params;
}

final class ListingMediaItem {
  const ListingMediaItem({
    required this.asset,
    this.status = ListingMediaUploadStatus.queued,
    this.progress = 0,
    this.uploaded,
    this.failure,
  });

  final ListingMediaAsset asset;
  final ListingMediaUploadStatus status;
  final double progress;
  final UploadedListingMedia? uploaded;

  /// Set only while [status] is [ListingMediaUploadStatus.failed].
  final ListingMediaFailure? failure;

  ListingMediaItem copyWith({
    ListingMediaUploadStatus? status,
    double? progress,
    UploadedListingMedia? uploaded,
    bool clearUploaded = false,
    ListingMediaFailure? failure,
    bool clearFailure = false,
  }) => ListingMediaItem(
    asset: asset,
    status: status ?? this.status,
    progress: progress ?? this.progress,
    uploaded: clearUploaded ? null : uploaded ?? this.uploaded,
    failure: clearFailure ? null : failure ?? this.failure,
  );
}

final class ListingMediaController extends ChangeNotifier {
  ListingMediaController(this._uploader);

  final ListingMediaUploader _uploader;
  final List<ListingMediaItem> _items = [];
  final Map<String, ListingUploadCancellation> _cancellations = {};

  List<ListingMediaItem> get items => List.unmodifiable(_items);
  int get imageCount =>
      _items.where((item) => item.asset.type == ListingMediaType.image).length;
  int get videoCount =>
      _items.where((item) => item.asset.type == ListingMediaType.video).length;
  bool get readyForSubmit =>
      readyForSubmitWithMinimum(ListingMediaAsset.minimumImages);

  bool readyForSubmitWithMinimum(int minimumImages) =>
      imageCount >= minimumImages &&
      _items.every((item) => item.status == ListingMediaUploadStatus.uploaded);

  List<ListingMediaDraftItem> get draftItems => _items
      .map(
        (item) => ListingMediaDraftItem(
          asset: item.asset,
          publicUrl: item.uploaded?.publicUrl,
          width: item.uploaded?.width,
          height: item.uploaded?.height,
        ),
      )
      .toList();

  void restore(List<ListingMediaDraftItem> values) {
    _items
      ..clear()
      ..addAll(
        values.map((value) {
          final uploaded = value.publicUrl == null
              ? null
              : UploadedListingMedia(
                  publicUrl: value.publicUrl!,
                  width: value.width,
                  height: value.height,
                );
          return ListingMediaItem(
            asset: value.asset,
            status: uploaded == null
                ? ListingMediaUploadStatus.queued
                : ListingMediaUploadStatus.uploaded,
            progress: uploaded == null ? 0 : 1,
            uploaded: uploaded,
          );
        }),
      );
    notifyListeners();
  }

  /// After [restore]: an upload the server has since swept (a draft reopened after the grace
  /// period) goes back to queued, so it is uploaded again from the phone's own copy instead of
  /// publishing a dead URL. A listing's existing media is never checked or touched.
  Future<void> verifyRestoredUploads() async {
    for (final item in List.of(_items)) {
      final uploaded = item.uploaded;
      if (uploaded == null ||
          item.asset.origin == ListingMediaOrigin.existingListing) {
        continue;
      }
      if (await _uploader.isStored(uploaded.publicUrl)) continue;
      final index = _index(item.asset.localId);
      if (index < 0) continue;
      _items[index] = ListingMediaItem(
        asset: item.asset,
        status: ListingMediaUploadStatus.queued,
        progress: 0,
      );
    }
    notifyListeners();
  }

  ListingMediaAddFailure? add(ListingMediaAsset asset) {
    if (!asset.hasAllowedType) return ListingMediaAddFailure.unsupportedType;
    if (!asset.hasAllowedSize) return ListingMediaAddFailure.tooLarge;
    if (!asset.hasAllowedDuration) return ListingMediaAddFailure.badDuration;
    if (_items.any((item) => _isDuplicate(item.asset, asset))) {
      return ListingMediaAddFailure.duplicate;
    }
    if (asset.type == ListingMediaType.image &&
        imageCount >= ListingMediaAsset.maximumImages) {
      return ListingMediaAddFailure.tooManyImages;
    }
    if (asset.type == ListingMediaType.video &&
        videoCount >= ListingMediaAsset.maximumVideos) {
      return ListingMediaAddFailure.tooManyVideos;
    }
    _items.add(ListingMediaItem(asset: asset));
    notifyListeners();
    return null;
  }

  /// Prefers comparing actual file content over [ListingMediaAsset.path]:
  /// re-picking the same photo from the gallery lands at a brand new temp
  /// path every time (the OS never reuses one), so a path-only comparison
  /// would let the same photo be added — and uploaded — more than once.
  /// Falls back to path+size when a hash isn't available (video, where
  /// hashing is skipped — see [ImagePickerListingMediaPicker]).
  static bool _isDuplicate(
    ListingMediaAsset existing,
    ListingMediaAsset incoming,
  ) {
    if (existing.contentHash != null && incoming.contentHash != null) {
      return existing.contentHash == incoming.contentHash;
    }
    return existing.path == incoming.path &&
        existing.sizeBytes == incoming.sizeBytes;
  }

  void reorder(int oldIndex, int newIndex) {
    final item = _items.removeAt(oldIndex);
    _items.insert(newIndex, item);
    notifyListeners();
  }

  /// Flips a queued item to the same "uploading" visual state a real
  /// upload uses, without touching progress/uploaded — for a guest
  /// author, where there's no session to actually upload to yet (see
  /// [ListingMediaCoordinator]'s local-processing simulation). Reuses the
  /// [ListingMediaUploadStatus.uploading] overlay so a freshly picked
  /// photo always gets a brief preloader moment, matching web (which
  /// shows the same spinner for a guest picking a file, even though
  /// nothing is actually sent over the network yet).
  void markProcessing(String localId) {
    final index = _index(localId);
    if (index < 0) return;
    _replace(
      index,
      _items[index].copyWith(status: ListingMediaUploadStatus.uploading),
    );
  }

  /// The other half of [markProcessing]: settles the item back to queued
  /// once the simulated processing delay elapses.
  void markQueued(String localId) {
    final index = _index(localId);
    if (index < 0 ||
        _items[index].status != ListingMediaUploadStatus.uploading) {
      return;
    }
    _replace(
      index,
      _items[index].copyWith(status: ListingMediaUploadStatus.queued),
    );
  }

  Future<void> upload(String localId) async {
    final index = _index(localId);
    if (index < 0 ||
        _items[index].status == ListingMediaUploadStatus.uploading) {
      return;
    }
    final cancellation = ListingUploadCancellation();
    _cancellations[localId] = cancellation;
    _replace(
      index,
      _items[index].copyWith(
        status: ListingMediaUploadStatus.uploading,
        progress: 0,
        clearUploaded: true,
        clearFailure: true,
      ),
    );
    try {
      final uploaded = await _uploader.upload(
        _items[index].asset,
        cancellation: cancellation,
        onProgress: (progress) {
          final current = _index(localId);
          if (current >= 0 &&
              _items[current].status == ListingMediaUploadStatus.uploading) {
            _replace(
              current,
              _items[current].copyWith(progress: progress.clamp(0, 1)),
            );
          }
        },
      );
      final current = _index(localId);
      if (current >= 0 && !cancellation.isCancelled) {
        _replace(
          current,
          _items[current].copyWith(
            status: ListingMediaUploadStatus.uploaded,
            progress: 1,
            uploaded: uploaded,
          ),
        );
      }
    } on Object catch (error) {
      final current = _index(localId);
      if (current >= 0) {
        final cancelled = cancellation.isCancelled;
        _replace(
          current,
          _items[current].copyWith(
            status: cancelled
                ? ListingMediaUploadStatus.cancelled
                : ListingMediaUploadStatus.failed,
            failure: cancelled ? null : ListingMediaFailure.from(error),
          ),
        );
      }
    } finally {
      _cancellations.remove(localId);
    }
  }

  Future<void> uploadPending() async {
    for (final item in [..._items]) {
      if (item.status != ListingMediaUploadStatus.uploaded) {
        await upload(item.asset.localId);
      }
    }
  }

  void cancel(String localId) => _cancellations[localId]?.cancel();

  Future<void> remove(String localId) async {
    cancel(localId);
    final index = _index(localId);
    if (index < 0) return;
    final item = _items.removeAt(index);
    final uploaded = item.uploaded;
    notifyListeners();
    if (uploaded != null &&
        item.asset.origin != ListingMediaOrigin.existingListing) {
      await _uploader.discard(uploaded.publicUrl);
    }
  }

  int _index(String localId) =>
      _items.indexWhere((item) => item.asset.localId == localId);

  void _replace(int index, ListingMediaItem item) {
    _items[index] = item;
    notifyListeners();
  }
}
