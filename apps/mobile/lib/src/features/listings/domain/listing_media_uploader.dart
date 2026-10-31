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

  /// Whether an earlier upload is still in storage. A draft keeps its uploaded URLs on the phone;
  /// the server sweeps uploads that no listing uses after a grace period, so a draft reopened
  /// days later may point at a deleted file. False only when storage answers that it is gone.
  Future<bool> isStored(String publicUrl);
}
