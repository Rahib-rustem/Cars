import 'dart:io';

import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';
import 'package:crypto/crypto.dart';
import 'dart:convert';

import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_uploader.dart';

final class ApiListingMediaUploader implements ListingMediaUploader {
  const ApiListingMediaUploader(this._api, this._uploadDio, this._apiDio);

  final MobileMediaApi _api;
  final Dio _uploadDio;

  /// The signed-in API client — a photo goes to the backend itself, not to storage.
  final Dio _apiDio;

  /// A full 10 MB original over a slow mobile connection.
  static const _photoSendTimeout = Duration(minutes: 2);

  @override
  Future<UploadedListingMedia> upload(
    ListingMediaAsset asset, {
    required void Function(double progress) onProgress,
    required ListingUploadCancellation cancellation,
  }) async {
    if (asset.type == ListingMediaType.image) {
      return _uploadPhoto(asset, onProgress: onProgress, cancellation: cancellation);
    }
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

  /// The photo as it is, in one request (same as web POST /api/media/photos): the server
  /// stores, validates and normalises it and answers with the stored copy — nothing is resized
  /// on the phone. Over 10 MB is refused by the server from its Content-Length alone.
  Future<UploadedListingMedia> _uploadPhoto(
    ListingMediaAsset asset, {
    required void Function(double progress) onProgress,
    required ListingUploadCancellation cancellation,
  }) async {
    final cancelToken = CancelToken();
    cancellation.attach(() => cancelToken.cancel('user_cancelled'));
    final response = await _apiDio.post<Map<String, dynamic>>(
      '/api/mobile/v1/media/photos',
      data: File(asset.path).openRead(),
      options: Options(
        headers: {
          Headers.contentTypeHeader: asset.contentType,
          Headers.contentLengthHeader: asset.sizeBytes,
        },
        sendTimeout: _photoSendTimeout,
      ),
      cancelToken: cancelToken,
      onSendProgress: (sent, total) {
        if (total > 0) onProgress(sent / total);
      },
    );
    final body = response.data;
    final publicUrl = body?['publicUrl'] as String?;
    if (publicUrl == null) {
      throw const FormatException('Incomplete photo upload response');
    }
    return UploadedListingMedia(
      publicUrl: publicUrl,
      width: (body?['width'] as num?)?.toInt(),
      height: (body?['height'] as num?)?.toInt(),
    );
  }

  @override
  Future<bool> isStored(String publicUrl) async {
    try {
      final response = await _uploadDio.headUri<void>(
        Uri.parse(publicUrl),
        options: Options(validateStatus: (_) => true),
      );
      final status = response.statusCode ?? 200;
      return status != 404 && status != 403;
    } on DioException {
      // offline or a timeout says nothing about the file — keep it; publishing reports a real loss
      return true;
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
