import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';

abstract interface class ListingMediaFileStore {
  Future<ListingMediaAsset> persist(
    int ownerId,
    ListingMediaAsset asset, {
    int? listingId,
  });

  Future<void> delete(int ownerId, ListingMediaAsset asset, {int? listingId});

  Future<void> clear(int ownerId, {int? listingId});
}
