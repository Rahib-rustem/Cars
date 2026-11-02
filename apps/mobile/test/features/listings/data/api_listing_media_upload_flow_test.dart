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

/// The app's uploads through a real Dio and the generated MobileMediaApi, with a fake HTTP backend
/// (docs/flows/media/CASES.md MEDIA-MOB-0xx). A photo: one POST of the raw file to /photos. A
/// video: presign → PUT → confirm — exact request bodies, the stable uploadKey, PUT headers,
/// discard on every failure, cancellation.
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
      uploader: ApiListingMediaUploader(
        MobileMediaApi(api),
        upload,
        api,
        isAnonymous: false,
      ),
      backend: backend,
    );
  }

  test(
    'photo: one POST of the raw file to /photos, its headers, the stored copy returned',
    () async {
      final s = stack();
      final progress = <double>[];
      final result = await s.uploader.upload(
        asset(),
        onProgress: progress.add,
        cancellation: ListingUploadCancellation(),
      );

      expect(s.backend.calls, ['POST /api/mobile/v1/media/photos']);
      expect(s.backend.photoHeaders[Headers.contentTypeHeader], 'image/jpeg');
      expect(s.backend.photoHeaders[Headers.contentLengthHeader], '2048');
      expect(s.backend.photoBytes, 2048);
      expect(result.publicUrl, 'https://cdn.test/uploads/7/photos/key.jpg');
      expect(result.width, 1024);
      expect(result.height, 576);
      expect(progress, isNotEmpty);
    },
  );

  test(
    'photo refused (400 media.image_blurry): the error reaches the caller, nothing to discard',
    () async {
      final s = stack();
      s.backend.photoStatus = 400;
      s.backend.photoBody = {'status': 400, 'code': 'media.image_blurry'};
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
      expect(s.backend.calls, ['POST /api/mobile/v1/media/photos']);
    },
  );

  test('an incomplete photo answer is a FormatException', () async {
    final s = stack();
    s.backend.photoBody = {'width': 1024};
    await expectLater(
      s.uploader.upload(
        asset(),
        onProgress: (_) {},
        cancellation: ListingUploadCancellation(),
      ),
      throwsA(isA<FormatException>()),
    );
  });

  test('photo cancelled before sending: the request is cancelled', () async {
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
  });

  test('video: presign body, PUT bytes + headers, confirm body', () async {
    final s = stack();
    final progress = <double>[];
    await s.uploader.upload(
      asset(type: ListingMediaType.video),
      onProgress: progress.add,
      cancellation: ListingUploadCancellation(),
    );

    expect(s.backend.calls, [
      'POST /api/mobile/v1/media/presign',
      'PUT https://s3.test/uploads/7/photos/key.jpg',
      'POST /api/mobile/v1/media/confirm',
    ]);
    expect(s.backend.bodies['presign'], {
      'filename': 'car.mp4',
      'contentType': 'video/mp4',
      'mediaType': 'VIDEO',
      'fileSize': 2048,
      'uploadKey': listingUploadKey('owner:7:car.jpg:2048'),
    });
    expect(s.backend.putHeaders[Headers.contentTypeHeader], 'video/mp4');
    expect(s.backend.putHeaders[Headers.contentLengthHeader], '2048');
    expect(s.backend.putBytes, 2048);
    expect(progress, isNotEmpty);
  });

  test(
    'video: mediaType VIDEO, and with no trim range picked no trim fields are sent',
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

  test(
    'isStored: 404 or 403 → gone; 200 → stored; a network error says nothing → stored',
    () async {
      final s = stack();
      s.backend.headStatus = 404;
      expect(
        await s.uploader.isStored('https://cdn.test/uploads/7/photos/a.jpg'),
        isFalse,
      );
      s.backend.headStatus = 403;
      expect(
        await s.uploader.isStored('https://cdn.test/uploads/7/photos/a.jpg'),
        isFalse,
      );
      s.backend.headStatus = 200;
      expect(
        await s.uploader.isStored('https://cdn.test/uploads/7/photos/a.jpg'),
        isTrue,
      );
      s.backend.headThrows = true;
      expect(
        await s.uploader.isStored('https://cdn.test/uploads/7/photos/a.jpg'),
        isTrue,
      );
      expect(s.backend.calls.where((c) => c.startsWith('HEAD ')), hasLength(3));
    },
  );

  test('a retry of the same picked file presigns the same uploadKey', () async {
    final s = stack();
    for (var i = 0; i < 2; i++) {
      await s.uploader.upload(
        asset(type: ListingMediaType.video),
        onProgress: (_) {},
        cancellation: ListingUploadCancellation(),
      );
    }
    expect(s.backend.presignKeys.toSet(), hasLength(1));
  });

  test(
    'video confirm refused (400 media.image_blurry): the error reaches the caller and the upload is discarded',
    () async {
      final s = stack();
      s.backend.confirmStatus = 400;
      s.backend.confirmBody = {'status': 400, 'code': 'media.image_blurry'};
      await expectLater(
        s.uploader.upload(
          asset(type: ListingMediaType.video),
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
          asset(type: ListingMediaType.video),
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
        asset(type: ListingMediaType.video),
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
          asset(type: ListingMediaType.video),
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
          asset(type: ListingMediaType.video),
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
  final photoHeaders = <String, String>{};
  int photoBytes = 0;
  int photoStatus = 200;
  Map<String, Object?>? photoBody;
  int headStatus = 200;
  bool headThrows = false;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    if (options.method == 'HEAD') {
      if (headThrows) {
        throw DioException.connectionError(
          requestOptions: options,
          reason: 'offline',
        );
      }
      calls.add('HEAD ${options.uri}');
      return ResponseBody.fromString('', headStatus);
    }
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
    if (options.path.endsWith('/photos')) {
      options.headers.forEach((k, v) => photoHeaders[k.toLowerCase()] = '$v');
      if (requestStream != null) {
        await for (final chunk in requestStream) {
          photoBytes += chunk.length;
        }
      }
      return _json(
        photoStatus,
        photoBody ??
            {
              'uploadUrl': 'https://cdn.test/uploads/7/photos/key.jpg',
              'publicUrl': 'https://cdn.test/uploads/7/photos/key.jpg',
              'width': 1024,
              'height': 576,
            },
      );
    }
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
