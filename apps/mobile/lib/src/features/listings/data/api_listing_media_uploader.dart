import 'dart:io';

import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';
import 'package:crypto/crypto.dart';
import 'dart:convert';

import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_uploader.dart';

final class ApiListingMediaUploader implements ListingMediaUploader {
  const ApiListingMediaUploader(this._api, this._uploadDio);

  final MobileMediaApi _api;
  final Dio _uploadDio;

  @override
  Future<UploadedListingMedia> upload(
    ListingMediaAsset asset, {
    required void Function(double progress) onProgress,
    required ListingUploadCancellation cancellation,
  }) async {
    final presigned = (await _api.presign(
      presignRequest: PresignRequest(
        filename: asset.filename,
        contentType: asset.contentType,
        mediaType: asset.type == ListingMediaType.image ? 'IMAGE' : 'VIDEO',
        fileSize: asset.sizeBytes,
        uploadKey: listingUploadKey(asset.localId),
      ),
    )).data;
    final uploadUrl = presigned?.uploadUrl;
    final publicUrl = presigned?.publicUrl;
    if (uploadUrl == null || publicUrl == null) {
      throw const FormatException('Incomplete presign response');
    }

    try {
      final cancelToken = CancelToken();
      cancellation.attach(() => cancelToken.cancel('user_cancelled'));
      final file = File(asset.path);
      await _uploadDio.putUri<void>(
        Uri.parse(uploadUrl),
        data: file.openRead(),
        options: Options(
          headers: {
            Headers.contentTypeHeader: asset.contentType,
            Headers.contentLengthHeader: asset.sizeBytes,
          },
        ),
        cancelToken: cancelToken,
        onSendProgress: (sent, total) {
          if (total > 0) onProgress(sent / total);
        },
      );
      final confirmed = (await _api.confirm(
        confirmUploadRequest: ConfirmUploadRequest(
          publicUrl: publicUrl,
          mediaType: asset.type == ListingMediaType.image ? 'IMAGE' : 'VIDEO',
        ),
      )).data;
      if (confirmed?.publicUrl == null) {
        throw const FormatException('Incomplete confirm response');
      }
      return UploadedListingMedia(
        publicUrl: confirmed!.publicUrl!,
        width: confirmed.width,
        height: confirmed.height,
      );
    } on Object {
      try {
        await discard(publicUrl);
      } on Object {
        // Best effort; the caller keeps failed items retryable.
      }
      rethrow;
    }
  }

  @override
  Future<void> discard(String publicUrl) async {
    await _api.discard(
      discardUploadRequest: DiscardUploadRequest(publicUrl: publicUrl),
    );
  }
}

String listingUploadKey(String localId) =>
    sha256.convert(utf8.encode(localId)).toString();
