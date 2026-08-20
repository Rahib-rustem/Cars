import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';

abstract interface class ListingMediaPicker {
  Future<List<ListingMediaAsset>> pickGalleryImages();

  Future<ListingMediaAsset?> takePhoto();

  Future<ListingMediaAsset?> pickVideo();

  Future<ListingMediaAsset?> recordVideo();
}
