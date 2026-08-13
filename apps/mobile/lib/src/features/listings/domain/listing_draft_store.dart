import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';

abstract interface class ListingDraftStore {
  Future<ListingDraft?> read(int ownerId);

  Future<void> write(int ownerId, ListingDraft draft);

  Future<void> clear(int ownerId);
}
