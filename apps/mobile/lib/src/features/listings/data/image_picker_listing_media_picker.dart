import 'package:crypto/crypto.dart';
import 'package:image_picker/image_picker.dart';

import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_picker.dart';

final class ImagePickerListingMediaPicker implements ListingMediaPicker {
  ImagePickerListingMediaPicker(this._picker);

  final ImagePicker _picker;
  static const _listingImageMaxEdge = 1024.0;
  static const _listingImageQuality = 76;

  @override
  Future<List<ListingMediaAsset>> pickGalleryImages() async {
    final files = await _picker.pickMultiImage(
      maxWidth: _listingImageMaxEdge,
      maxHeight: _listingImageMaxEdge,
      imageQuality: _listingImageQuality,
    );
    return Future.wait(files.map((file) => _map(file, ListingMediaType.image)));
  }

  @override
  Future<ListingMediaAsset?> takePhoto() async {
    final file = await _picker.pickImage(
      source: ImageSource.camera,
      maxWidth: _listingImageMaxEdge,
      maxHeight: _listingImageMaxEdge,
      imageQuality: _listingImageQuality,
    );
    return file == null ? null : _map(file, ListingMediaType.image);
  }

  @override
  Future<ListingMediaAsset?> pickVideo() async {
    final file = await _picker.pickVideo(source: ImageSource.gallery);
    return file == null ? null : _map(file, ListingMediaType.video);
  }

  @override
  Future<ListingMediaAsset?> recordVideo() async {
    final file = await _picker.pickVideo(
      source: ImageSource.camera,
      maxDuration: const Duration(seconds: 90),
    );
    return file == null ? null : _map(file, ListingMediaType.video);
  }

  Future<ListingMediaAsset> _map(XFile file, ListingMediaType type) async {
    // The OS hands `image_picker` a fresh temp copy at a brand new path
    // every time, even for the exact same photo re-picked from the same
    // gallery item — so only a hash of the actual bytes can tell "this is
    // the same file again" from "this is a different file that happens to
    // be the same size" (see ListingMediaAsset.contentHash). Skipped for
    // video: reading a file up to 200MB into memory just to hash it isn't
    // worth it for something users rarely re-pick by accident.
    final contentHash = type == ListingMediaType.image
        ? md5.convert(await file.readAsBytes()).toString()
        : null;
    return ListingMediaAsset(
      localId: '${DateTime.now().microsecondsSinceEpoch}:${file.name}',
      path: file.path,
      filename: file.name,
      contentType: file.mimeType ?? _contentType(file.name),
      sizeBytes: await file.length(),
      type: type,
      contentHash: contentHash,
    );
  }

  static String _contentType(String filename) {
    final lower = filename.toLowerCase();
    if (lower.endsWith('.png')) return 'image/png';
    if (lower.endsWith('.webp')) return 'image/webp';
    if (lower.endsWith('.mp4')) return 'video/mp4';
    if (lower.endsWith('.mov')) return 'video/quicktime';
    if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
    return 'application/octet-stream';
  }
}
