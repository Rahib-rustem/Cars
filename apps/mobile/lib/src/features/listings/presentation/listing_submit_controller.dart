import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft_store.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_file_store.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_request_mapper.dart';

final class ListingSubmitController extends ChangeNotifier {
  ListingSubmitController({
    required int ownerId,
    required ListingRepository repository,
    required ListingDraftStore drafts,
    required ListingMediaFileStore files,
    ListingRequestMapper mapper = const ListingRequestMapper(),
  }) : this._(ownerId, repository, drafts, files, mapper);

  ListingSubmitController._(
    this._ownerId,
    this._repository,
    this._drafts,
    this._files,
    this._mapper,
  );

  final int _ownerId;
  final ListingRepository _repository;
  final ListingDraftStore _drafts;
  final ListingMediaFileStore _files;
  final ListingRequestMapper _mapper;
  Future<bool>? _submission;

  bool submitting = false;
  int? listingId;
  AppFailure? failure;

  Future<bool> submit(ListingDraft draft, {int minimumImages = 3}) =>
      _submission ??= _submit(
        draft,
        minimumImages,
      ).whenComplete(() => _submission = null);

  Future<bool> _submit(ListingDraft draft, int minimumImages) async {
    submitting = true;
    failure = null;
    notifyListeners();
    try {
      final result = await _repository.save(
        request: _mapper.map(draft, minimumImages: minimumImages),
        submissionKey: draft.submissionKey!,
        listingId: draft.listingId,
      );
      switch (result) {
        case Success(value: final saved):
          listingId = saved.id;
          await _drafts.clear(_ownerId, listingId: draft.listingId);
          await _files.clear(_ownerId, listingId: draft.listingId);
          return true;
        case Failure(failure: final nextFailure):
          failure = nextFailure;
          return false;
      }
    } on Object {
      failure = const UnexpectedFailure();
      return false;
    } finally {
      submitting = false;
      notifyListeners();
    }
  }
}
