import 'dart:io';

import 'package:path_provider/path_provider.dart';

import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_file_store.dart';

typedef AppSupportDirectoryProvider = Future<Directory> Function();

final class PrivateListingMediaFileStore implements ListingMediaFileStore {
  PrivateListingMediaFileStore({AppSupportDirectoryProvider? supportDirectory})
    : _supportDirectory = supportDirectory ?? getApplicationSupportDirectory;

  final AppSupportDirectoryProvider _supportDirectory;

  @override
  Future<ListingMediaAsset> persist(
    int ownerId,
    ListingMediaAsset asset, {
    int? listingId,
  }) async {
    final source = File(asset.path);
    if (!await source.exists()) {
      throw const FileSystemException('Media missing');
    }
    final ownerDirectory = await _scopeDirectory(ownerId, listingId);
    await ownerDirectory.create(recursive: true);
    final safeId = asset.localId.replaceAll(RegExp(r'[^a-zA-Z0-9_-]'), '_');
    final target = File('${ownerDirectory.path}/$safeId${_extension(asset)}');
    if (source.absolute.path != target.absolute.path) {
      await source.copy(target.path);
    }
    return ListingMediaAsset(
      localId: asset.localId,
      path: target.path,
      filename: asset.filename,
      contentType: asset.contentType,
      sizeBytes: await target.length(),
      type: asset.type,
      contentHash: asset.contentHash,
      durationSeconds: asset.durationSeconds,
      trimStartSeconds: asset.trimStartSeconds,
      trimEndSeconds: asset.trimEndSeconds,
    );
  }

  @override
  Future<void> delete(
    int ownerId,
    ListingMediaAsset asset, {
    int? listingId,
  }) async {
    final ownerDirectory = await _scopeDirectory(ownerId, listingId);
    final candidate = File(asset.path).absolute;
    final ownerPath =
        '${ownerDirectory.absolute.path}${Platform.pathSeparator}';
    if (!candidate.path.startsWith(ownerPath)) return;
    if (await candidate.exists()) await candidate.delete();
  }

  @override
  Future<void> clear(int ownerId, {int? listingId}) async {
    final directory = await _scopeDirectory(ownerId, listingId);
    if (await directory.exists()) await directory.delete(recursive: true);
  }

  Future<Directory> _scopeDirectory(int ownerId, int? listingId) async {
    final root = await _supportDirectory();
    final scope = listingId == null ? 'create' : 'edit_$listingId';
    return Directory('${root.path}/listing_drafts/$ownerId/$scope/media');
  }

  static String _extension(ListingMediaAsset asset) =>
      switch (asset.contentType) {
        'image/png' => '.png',
        'image/webp' => '.webp',
        'video/mp4' => '.mp4',
        'video/quicktime' => '.mov',
        _ => '.jpg',
      };
}
