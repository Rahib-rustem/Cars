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

  /// A guest author has no session yet, so a picked photo can't actually
  /// upload — see [_pick], which shows a brief simulated preloader for
  /// them instead of a real one, matching web's guest behavior.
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

  Future<void> pickVideo() async {
    await _pick(() async {
      final value = await _picker.pickVideo();
      return value == null ? const [] : [value];
    });
  }

  Future<void> recordVideo() async {
    await _pick(() async {
      final value = await _picker.recordVideo();
      return value == null ? const [] : [value];
    });
  }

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
        // A tile always gets its preloader moment right after landing in
        // the grid — matches web, which uploads (real session) or just
        // shows the spinner for its minimum duration (no session yet)
        // the instant a file is picked, rather than only once the user
        // separately taps an upload action.
        if (isAnonymous) {
          uploads.markProcessing(persisted.localId);
          await Future<void>.delayed(_simulatedProcessingDelay);
          uploads.markQueued(persisted.localId);
        } else {
          // A real upload on a fast connection can finish in well under
          // a frame, which reads as "no preloader ever showed" even
          // though the status genuinely did flip to uploading — matches
          // web, which pads every upload (not just the guest's simulated
          // one) out to the same minimum so the spinner is always
          // actually perceptible, not just technically present.
          final startedAt = DateTime.now();
          await upload(persisted.localId);
          final elapsed = DateTime.now().difference(startedAt);
          if (elapsed < _simulatedProcessingDelay) {
            await Future<void>.delayed(_simulatedProcessingDelay - elapsed);
          }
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

  Future<void> _persistDraft() => _form.updateMedia(uploads.draftItems);

  @override
  void dispose() {
    uploads.removeListener(notifyListeners);
    uploads.dispose();
    super.dispose();
  }
}
