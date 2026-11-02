import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_file_store.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_picker.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_form_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_media_controller.dart';

enum ListingMediaPickerFailure { permissionDenied, unavailable }

final class ListingMediaCoordinator extends ChangeNotifier {
  ListingMediaCoordinator({
    required int ownerId,
    required ListingFormController form,
    required ListingMediaController uploads,
    required ListingMediaPicker picker,
    required ListingMediaFileStore files,
    required bool isAnonymous,
    int? listingId,
  }) : this._(ownerId, listingId, form, uploads, picker, files, isAnonymous);

  ListingMediaCoordinator._(
    this._ownerId,
    this._listingId,
    this._form,
    this.uploads,
    this._picker,
    this._files,
    this.isAnonymous,
  ) {
    uploads.addListener(notifyListeners);
  }

  /// A guest author has no session yet — their uploads go through the same
  /// real presign/confirm flow as a signed-in user's, just scoped to an
  /// anonymous draftId instead of a userId (see ApiListingMediaUploader).
  /// Nothing here branches on it any more; it's kept only as information
  /// the UI may still want (e.g. a guest hint banner), matching web, where
  /// `isAuthenticated` no longer changes which upload path Step3Media takes
  /// either.
  final bool isAnonymous;

  static const _simulatedProcessingDelay = Duration(milliseconds: 550);

  final int _ownerId;
  final int? _listingId;
  final ListingFormController _form;
  final ListingMediaPicker _picker;
  final ListingMediaFileStore _files;
  final ListingMediaController uploads;
  ListingMediaPickerFailure? pickerFailure;
  ListingMediaAddFailure? addFailure;
  bool picking = false;

  /// A video just picked, awaiting the user's trim choice — mirrors web's
  /// Step3Media `trimCandidate` state. Non-null makes the UI push the trim
  /// screen; nothing is persisted or uploaded until [confirmTrim].
  ListingMediaAsset? trimCandidate;
  bool trimSubmitting = false;
  bool trimSubmitFailed = false;

  int get minimumImages => _form.minimumImages;

  bool get readyForSubmit => uploads.readyForSubmitWithMinimum(minimumImages);

  Future<void> initialize() async {
    await _form.initialize();
    uploads.restore(_form.draft.media);
    await uploads.verifyRestoredUploads();
  }

  Future<void> pickGallery() => _pick(_picker.pickGalleryImages);

  Future<void> takePhoto() async {
    await _pick(() async {
      final value = await _picker.takePhoto();
      return value == null ? const [] : [value];
    });
  }

  Future<void> pickVideo() => _pickVideo(_picker.pickVideo);

  Future<void> recordVideo() => _pickVideo(_picker.recordVideo);

  Future<void> upload(String localId) async {
    await uploads.upload(localId);
    await _persistDraft();
  }

  Future<void> uploadPending() async {
    await uploads.uploadPending();
    await _persistDraft();
  }

  void cancel(String localId) => uploads.cancel(localId);

  Future<void> remove(String localId) async {
    final item = uploads.items
        .where((value) => value.asset.localId == localId)
        .firstOrNull;
    await uploads.remove(localId);
    if (item != null && item.asset.origin == ListingMediaOrigin.local) {
      await _files.delete(_ownerId, item.asset, listingId: _listingId);
    }
    await _persistDraft();
  }

  Future<void> reorder(int oldIndex, int newIndex) async {
    uploads.reorder(oldIndex, newIndex);
    await _persistDraft();
  }

  /// Clears a pending trim pick without adding or uploading anything —
  /// the picked temp file is simply left for the OS to reclaim, same as
  /// cancelling a photo pick never having started.
  void cancelTrim() {
    trimCandidate = null;
    trimSubmitFailed = false;
    notifyListeners();
  }

  /// Confirms the chosen [trimStartSeconds, trimEndSeconds) range for
  /// [trimCandidate], then persists, adds, and immediately uploads it —
  /// stays `trimSubmitting` for exactly as long as the real upload (and,
  /// server-side, the ffmpeg trim) takes, matching web's VideoTrimModal,
  /// which keeps its own modal open with a processing state across that
  /// same wait rather than closing early and leaving the grid showing
  /// nothing for however long compression takes. Returns false (and leaves
  /// [trimCandidate] in place for a retry) on any failure.
  Future<bool> confirmTrim(
    double trimStartSeconds,
    double trimEndSeconds,
  ) async {
    final selected = trimCandidate;
    if (selected == null) return false;
    trimSubmitting = true;
    trimSubmitFailed = false;
    notifyListeners();
    try {
      final durationSeconds = selected.durationSeconds ?? trimEndSeconds;
      // The trim screen's own handle clamping never allows a selection
      // longer than maxVideoSeconds, so a confirmed full-range selection
      // can only happen when the source already fit within it — uploads
      // the source as-is rather than sending trim params and making the
      // server re-encode a clip that didn't need cutting.
      final isFullRange =
          trimStartSeconds <= 0.05 && trimEndSeconds >= durationSeconds - 0.05;
      final toAdd = isFullRange
          ? selected
          : selected.copyWithTrim(
              durationSeconds: durationSeconds,
              trimStartSeconds: trimStartSeconds,
              trimEndSeconds: trimEndSeconds,
            );

      final persisted = await _files.persist(
        _ownerId,
        toAdd,
        listingId: _listingId,
      );
      final failure = uploads.add(persisted);
      if (failure != null) {
        addFailure = failure;
        await _files.delete(_ownerId, persisted, listingId: _listingId);
        trimCandidate = null;
        trimSubmitting = false;
        notifyListeners();
        return false;
      }

      await upload(persisted.localId);
      final uploaded = uploads.items
          .where((item) => item.asset.localId == persisted.localId)
          .firstOrNull;
      if (uploaded?.status != ListingMediaUploadStatus.uploaded) {
        throw Exception('video trim/upload failed');
      }

      trimCandidate = null;
      trimSubmitting = false;
      notifyListeners();
      return true;
    } on Object {
      trimSubmitting = false;
      trimSubmitFailed = true;
      notifyListeners();
      return false;
    }
  }

  Future<void> _pick(Future<List<ListingMediaAsset>> Function() request) async {
    picking = true;
    pickerFailure = null;
    addFailure = null;
    notifyListeners();
    try {
      for (final selected in await request()) {
        final persisted = await _files.persist(
          _ownerId,
          selected,
          listingId: _listingId,
        );
        final failure = uploads.add(persisted);
        if (failure != null) {
          addFailure = failure;
          await _files.delete(_ownerId, persisted, listingId: _listingId);
          continue;
        }
        // Every pick — guest or signed-in — gets the same real upload call
        // and the same minimum-visible-spinner padding: a real upload on a
        // fast connection can finish in well under a frame, which reads as
        // "no preloader ever showed" even though the status genuinely did
        // flip to uploading, unless it's padded out to a perceptible
        // minimum like this.
        final startedAt = DateTime.now();
        await upload(persisted.localId);
        final elapsed = DateTime.now().difference(startedAt);
        if (elapsed < _simulatedProcessingDelay) {
          await Future<void>.delayed(_simulatedProcessingDelay - elapsed);
        }
      }
      await _persistDraft();
    } on PlatformException catch (error) {
      final code = error.code.toLowerCase();
      pickerFailure = code.contains('denied') || code.contains('permission')
          ? ListingMediaPickerFailure.permissionDenied
          : ListingMediaPickerFailure.unavailable;
    } on Object {
      pickerFailure = ListingMediaPickerFailure.unavailable;
    } finally {
      picking = false;
      notifyListeners();
    }
  }

  /// Unlike [_pick], a picked video never gets persisted or added straight
  /// away — it always surfaces as [trimCandidate] first (see [confirmTrim]),
  /// matching web, which always opens VideoTrimModal on a valid pick rather
  /// than only when the source is over the limit, so the user can trim the
  /// start/end of a clip that already fits too.
  Future<void> _pickVideo(Future<ListingMediaAsset?> Function() request) async {
    picking = true;
    pickerFailure = null;
    addFailure = null;
    notifyListeners();
    try {
      final selected = await request();
      if (selected == null) return;
      if (!selected.hasAllowedType) {
        addFailure = ListingMediaAddFailure.unsupportedType;
        return;
      }
      if (!selected.hasAllowedSize) {
        addFailure = ListingMediaAddFailure.tooLarge;
        return;
      }
      if (!selected.hasAllowedDuration) {
        addFailure = ListingMediaAddFailure.badDuration;
        return;
      }
      if (uploads.videoCount >= ListingMediaAsset.maximumVideos) {
        addFailure = ListingMediaAddFailure.tooManyVideos;
        return;
      }
      trimCandidate = selected;
    } on PlatformException catch (error) {
      final code = error.code.toLowerCase();
      pickerFailure = code.contains('denied') || code.contains('permission')
          ? ListingMediaPickerFailure.permissionDenied
          : ListingMediaPickerFailure.unavailable;
    } on Object {
      pickerFailure = ListingMediaPickerFailure.unavailable;
    } finally {
      picking = false;
      notifyListeners();
    }
  }

  Future<void> _persistDraft() => _form.updateMedia(uploads.draftItems);

  @override
  void dispose() {
    uploads.removeListener(notifyListeners);
    uploads.dispose();
    super.dispose();
  }
}
