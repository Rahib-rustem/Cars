import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/listings/data/api_listing_media_uploader.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_uploader.dart';

/// The app's presign → PUT → confirm through a real Dio and the generated MobileMediaApi, with a
/// fake HTTP backend (docs/flows/media/CASES.md MEDIA-MOB-0xx): exact request bodies, the stable
/// uploadKey, PUT headers, discard on every failure, cancellation.
void main() {
  late Directory dir;
  late File photo;

  setUp(() async {
    dir = await Directory.systemTemp.createTemp('media-flow-test-');
    photo = File('${dir.path}/car.jpg')..writeAsBytesSync(List.filled(2048, 7));
  });
  tearDown(() => dir.delete(recursive: true));

  ListingMediaAsset asset({ListingMediaType type = ListingMediaType.image}) =>
      ListingMediaAsset(
        localId: 'owner:7:car.jpg:2048',
        path: photo.path,
        filename: type == ListingMediaType.image ? 'car.jpg' : 'car.mp4',
        contentType: type == ListingMediaType.image
            ? 'image/jpeg'
            : 'video/mp4',
        sizeBytes: 2048,
        type: type,
      );

  ({ApiListingMediaUploader uploader, _FakeBackend backend}) stack() {
    final backend = _FakeBackend();
    final api = Dio(BaseOptions(baseUrl: 'https://api.avtoline.test'))
      ..httpClientAdapter = backend;
    final upload = Dio()..httpClientAdapter = backend;
    return (
      uploader: ApiListingMediaUploader(MobileMediaApi(api), upload),
      backend: backend,
    );
  }

  test(
    'photo: presign body, PUT bytes + headers, confirm body, dimensions returned',
    () async {
      final s = stack();
      final progress = <double>[];
      final result = await s.uploader.upload(
        asset(),
        onProgress: progress.add,
        cancellation: ListingUploadCancellation(),
      );

      expect(s.backend.calls, [
        'POST /api/mobile/v1/media/presign',
        'PUT https://s3.test/uploads/7/photos/key.jpg',
        'POST /api/mobile/v1/media/confirm',
      ]);
      expect(s.backend.bodies['presign'], {
        'filename': 'car.jpg',
        'contentType': 'image/jpeg',
        'mediaType': 'IMAGE',
        'fileSize': 2048,
        'uploadKey': listingUploadKey('owner:7:car.jpg:2048'),
      });
      expect(s.backend.putHeaders[Headers.contentTypeHeader], 'image/jpeg');
      expect(s.backend.putHeaders[Headers.contentLengthHeader], '2048');
      expect(s.backend.putBytes, 2048);
      expect(s.backend.bodies['confirm'], {
        'publicUrl': 'https://cdn.test/uploads/7/photos/key.jpg',
        'mediaType': 'IMAGE',
      });
      expect(result.publicUrl, 'https://cdn.test/uploads/7/photos/key.jpg');
      expect(result.width, 1024);
      expect(result.height, 768);
      expect(progress, isNotEmpty);
    },
  );

  test(
    'video: mediaType VIDEO, no trim fields are ever sent (no trim UI on this branch)',
    () async {
      final s = stack();
      await s.uploader.upload(
        asset(type: ListingMediaType.video),
        onProgress: (_) {},
        cancellation: ListingUploadCancellation(),
      );
      expect(s.backend.bodies['presign']!['mediaType'], 'VIDEO');
      expect(s.backend.bodies['confirm'], {
        'publicUrl': 'https://cdn.test/uploads/7/photos/key.jpg',
        'mediaType': 'VIDEO',
      });
    },
  );

  test('a retry of the same picked file presigns the same uploadKey', () async {
    final s = stack();
    for (var i = 0; i < 2; i++) {
      await s.uploader.upload(
        asset(),
        onProgress: (_) {},
        cancellation: ListingUploadCancellation(),
      );
    }
    expect(s.backend.presignKeys.toSet(), hasLength(1));
  });

  test(
    'confirm refused (400 media.image_blurry): the error reaches the caller and the upload is discarded',
    () async {
      final s = stack();
      s.backend.confirmStatus = 400;
      s.backend.confirmBody = {'status': 400, 'code': 'media.image_blurry'};
      await expectLater(
        s.uploader.upload(
          asset(),
          onProgress: (_) {},
          cancellation: ListingUploadCancellation(),
        ),
        throwsA(
          isA<DioException>().having(
            (e) => (e.response?.data as Map)['code'],
            'code',
            'media.image_blurry',
          ),
        ),
      );
      expect(s.backend.calls.last, 'POST /api/mobile/v1/media/discard');
      expect(s.backend.bodies['discard'], {
        'publicUrl': 'https://cdn.test/uploads/7/photos/key.jpg',
      });
    },
  );

  test(
    'PUT fails (storage 403 / offline): no confirm, discard is attempted, the error is kept',
    () async {
      final s = stack();
      s.backend.putStatus = 403;
      await expectLater(
        s.uploader.upload(
          asset(),
          onProgress: (_) {},
          cancellation: ListingUploadCancellation(),
        ),
        throwsA(isA<DioException>()),
      );
      expect(
        s.backend.calls,
        isNot(contains('POST /api/mobile/v1/media/confirm')),
      );
      expect(s.backend.calls.last, 'POST /api/mobile/v1/media/discard');
    },
  );

  test('discard failing too does not hide the original error', () async {
    final s = stack();
    s.backend.confirmStatus = 400;
    s.backend.confirmBody = {'status': 400, 'code': 'media.decode_failed'};
    s.backend.discardStatus = 500;
    await expectLater(
      s.uploader.upload(
        asset(),
        onProgress: (_) {},
        cancellation: ListingUploadCancellation(),
      ),
      throwsA(
        isA<DioException>().having(
          (e) => (e.response?.data as Map)['code'],
          'code',
          'media.decode_failed',
        ),
      ),
    );
  });

  test(
    'an incomplete presign answer is a FormatException, nothing is PUT',
    () async {
      final s = stack();
      s.backend.presignBody = {'publicUrl': 'https://cdn.test/x.jpg'};
      await expectLater(
        s.uploader.upload(
          asset(),
          onProgress: (_) {},
          cancellation: ListingUploadCancellation(),
        ),
        throwsA(isA<FormatException>()),
      );
      expect(s.backend.calls, ['POST /api/mobile/v1/media/presign']);
    },
  );

  test(
    'cancelled before the PUT: the request is cancelled, no confirm, discard attempted',
    () async {
      final s = stack();
      final cancellation = ListingUploadCancellation()..cancel();
      await expectLater(
        s.uploader.upload(
          asset(),
          onProgress: (_) {},
          cancellation: cancellation,
        ),
        throwsA(
          isA<DioException>().having(
            (e) => e.type,
            'type',
            DioExceptionType.cancel,
          ),
        ),
      );
      expect(
        s.backend.calls,
        isNot(contains('POST /api/mobile/v1/media/confirm')),
      );
    },
  );
}

final class _FakeBackend implements HttpClientAdapter {
  final calls = <String>[];
  final bodies = <String, Map<String, Object?>>{};
  final presignKeys = <Object?>[];
  final putHeaders = <String, String>{};
  int putBytes = 0;
  int putStatus = 200;
  int confirmStatus = 200;
  int discardStatus = 204;
  Map<String, Object?>? confirmBody;
  Map<String, Object?>? presignBody;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    if (options.method == 'PUT') {
      calls.add('PUT ${options.uri}');
      options.headers.forEach((k, v) => putHeaders[k.toLowerCase()] = '$v');
      if (requestStream != null) {
        await for (final chunk in requestStream) {
          putBytes += chunk.length;
        }
      }
      return ResponseBody.fromString('', putStatus);
    }
    calls.add('${options.method} ${options.path}');
    final data = options.data is String
        ? jsonDecode(options.data as String)
        : options.data;
    final body = (data as Map).cast<String, Object?>();
    if (options.path.endsWith('/presign')) {
      bodies['presign'] = body;
      presignKeys.add(body['uploadKey']);
      return _json(
        200,
        presignBody ??
            {
              'uploadUrl': 'https://s3.test/uploads/7/photos/key.jpg',
              'publicUrl': 'https://cdn.test/uploads/7/photos/key.jpg',
            },
      );
    }
    if (options.path.endsWith('/confirm')) {
      bodies['confirm'] = body;
      return _json(
        confirmStatus,
        confirmBody ??
            {
              'uploadUrl': 'https://cdn.test/uploads/7/photos/key.jpg',
              'publicUrl': 'https://cdn.test/uploads/7/photos/key.jpg',
              'width': 1024,
              'height': 768,
            },
      );
    }
    if (options.path.endsWith('/discard')) {
      bodies['discard'] = body;
      return ResponseBody.fromString('', discardStatus);
    }
    return _json(404, {'status': 404, 'code': 'not_found'});
  }

  ResponseBody _json(int status, Object body) => ResponseBody.fromString(
    jsonEncode(body),
    status,
    headers: {
      Headers.contentTypeHeader: ['application/json'],
    },
  );

  @override
  void close({bool force = false}) {}
}
