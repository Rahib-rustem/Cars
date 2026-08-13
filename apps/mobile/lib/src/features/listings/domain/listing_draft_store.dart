import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';

abstract interface class ListingDraftStore {
  Future<ListingDraft?> read(int ownerId, {int? listingId});

  Future<void> write(int ownerId, ListingDraft draft, {int? listingId});

  Future<void> clear(int ownerId, {int? listingId});

  Future<void> clearAllForOwner(int ownerId);
}
