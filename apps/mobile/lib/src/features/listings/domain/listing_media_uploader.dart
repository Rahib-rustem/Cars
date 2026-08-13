import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';

final class UploadedListingMedia {
  const UploadedListingMedia({
    required this.publicUrl,
    this.width,
    this.height,
  });

  final String publicUrl;
  final int? width;
  final int? height;
}

final class ListingUploadCancellation {
  bool _cancelled = false;
  void Function()? _cancel;

  bool get isCancelled => _cancelled;

  void attach(void Function() cancel) {
    _cancel = cancel;
    if (_cancelled) cancel();
  }

  void cancel() {
    if (_cancelled) return;
    _cancelled = true;
    _cancel?.call();
  }
}

abstract interface class ListingMediaUploader {
  Future<UploadedListingMedia> upload(
    ListingMediaAsset asset, {
    required void Function(double progress) onProgress,
    required ListingUploadCancellation cancellation,
  });

  Future<void> discard(String publicUrl);
}
