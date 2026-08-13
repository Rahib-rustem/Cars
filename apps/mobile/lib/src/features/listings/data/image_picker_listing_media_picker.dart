import 'package:image_picker/image_picker.dart';

import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_picker.dart';

final class ImagePickerListingMediaPicker implements ListingMediaPicker {
  ImagePickerListingMediaPicker(this._picker);

  final ImagePicker _picker;

  @override
  Future<List<ListingMediaAsset>> pickGalleryImages() async {
    final files = await _picker.pickMultiImage();
    return Future.wait(files.map((file) => _map(file, ListingMediaType.image)));
  }

  @override
  Future<ListingMediaAsset?> takePhoto() async {
    final file = await _picker.pickImage(source: ImageSource.camera);
    return file == null ? null : _map(file, ListingMediaType.image);
  }

  @override
  Future<ListingMediaAsset?> pickVideo() async {
    final file = await _picker.pickVideo(source: ImageSource.gallery);
    return file == null ? null : _map(file, ListingMediaType.video);
  }

  Future<ListingMediaAsset> _map(XFile file, ListingMediaType type) async {
    return ListingMediaAsset(
      localId: '${DateTime.now().microsecondsSinceEpoch}:${file.name}',
      path: file.path,
      filename: file.name,
      contentType: file.mimeType ?? _contentType(file.name),
      sizeBytes: await file.length(),
      type: type,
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
