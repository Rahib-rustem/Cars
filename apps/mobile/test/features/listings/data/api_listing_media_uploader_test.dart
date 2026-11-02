import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/listings/data/api_listing_media_uploader.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_uploader.dart';

void main() {
  test('upload retry key is stable, opaque, and API-valid', () {
    final first = listingUploadKey('owner:42:/private/image.jpg:1024');
    final retry = listingUploadKey('owner:42:/private/image.jpg:1024');

    expect(first, retry);
    expect(first, hasLength(64));
    expect(first, matches(RegExp(r'^[a-f0-9]{64}$')));
    expect(listingUploadKey('owner:42:/private/other.jpg:1024'), isNot(first));
  });

  late File file;

  setUp(() {
    file = File(
      '${Directory.systemTemp.path}/avtoline-upload-test-${DateTime.now().microsecondsSinceEpoch}.jpg',
    )..writeAsBytesSync(const [1, 2, 3, 4]);
  });

  tearDown(() {
    if (file.existsSync()) file.deleteSync();
  });

  // A video goes presign → PUT → confirm; a photo goes to /photos in one request.
  ListingMediaAsset asset({
    ListingMediaType type = ListingMediaType.video,
    double? trimStartSeconds,
    double? trimEndSeconds,
  }) => ListingMediaAsset(
    localId: 'a1',
    path: file.path,
    filename: type == ListingMediaType.video ? 'a1.mp4' : 'a1.jpg',
    contentType: type == ListingMediaType.video ? 'video/mp4' : 'image/jpeg',
    sizeBytes: 4,
    type: type,
    trimStartSeconds: trimStartSeconds,
    trimEndSeconds: trimEndSeconds,
  );

  test('authenticated upload never mints a draft or sends a draftId', () async {
    final adapter = _FakeMediaAdapter();
    final apiDio = Dio(BaseOptions(baseUrl: 'https://api.example'))
      ..httpClientAdapter = adapter;
    final uploader = ApiListingMediaUploader(
      MobileMediaApi(apiDio),
      Dio()..httpClientAdapter = _AnyOkAdapter(),
      apiDio,
      isAnonymous: false,
    );

    await uploader.upload(
      asset(),
      onProgress: (_) {},
      cancellation: ListingUploadCancellation(),
    );

    expect(adapter.draftCalls, 0);
    expect(
      adapter.requests['/api/mobile/v1/media/presign']?['draftId'],
      isNull,
    );
    expect(
      adapter.requests['/api/mobile/v1/media/confirm']?['draftId'],
      isNull,
    );
  });

  test('an anonymous upload mints a draft once and threads it through '
      'presign and confirm', () async {
    final adapter = _FakeMediaAdapter();
    final apiDio = Dio(BaseOptions(baseUrl: 'https://api.example'))
      ..httpClientAdapter = adapter;
    final uploader = ApiListingMediaUploader(
      MobileMediaApi(apiDio),
      Dio()..httpClientAdapter = _AnyOkAdapter(),
      apiDio,
      isAnonymous: true,
    );

    await uploader.upload(
      asset(),
      onProgress: (_) {},
      cancellation: ListingUploadCancellation(),
    );

    expect(adapter.draftCalls, 1);
    expect(
      adapter.requests['/api/mobile/v1/media/presign']?['draftId'],
      'draft-fixed-id',
    );
    expect(
      adapter.requests['/api/mobile/v1/media/confirm']?['draftId'],
      'draft-fixed-id',
    );
  });

  test('a second anonymous upload in the same uploader reuses the cached '
      'draftId instead of minting a new one', () async {
    final adapter = _FakeMediaAdapter();
    final apiDio = Dio(BaseOptions(baseUrl: 'https://api.example'))
      ..httpClientAdapter = adapter;
    final uploader = ApiListingMediaUploader(
      MobileMediaApi(apiDio),
      Dio()..httpClientAdapter = _AnyOkAdapter(),
      apiDio,
      isAnonymous: true,
    );

    await uploader.upload(
      asset(),
      onProgress: (_) {},
      cancellation: ListingUploadCancellation(),
    );
    await uploader.upload(
      asset(),
      onProgress: (_) {},
      cancellation: ListingUploadCancellation(),
    );

    expect(adapter.draftCalls, 1, reason: 'mints once, caches afterward');
  });

  test('concurrent first anonymous uploads dedupe onto the one in-flight '
      'draft mint', () async {
    final adapter = _FakeMediaAdapter(
      draftDelay: const Duration(milliseconds: 30),
    );
    final apiDio = Dio(BaseOptions(baseUrl: 'https://api.example'))
      ..httpClientAdapter = adapter;
    final uploader = ApiListingMediaUploader(
      MobileMediaApi(apiDio),
      Dio()..httpClientAdapter = _AnyOkAdapter(),
      apiDio,
      isAnonymous: true,
    );

    await Future.wait([
      uploader.upload(
        asset(),
        onProgress: (_) {},
        cancellation: ListingUploadCancellation(),
      ),
      uploader.upload(
        asset(),
        onProgress: (_) {},
        cancellation: ListingUploadCancellation(),
      ),
    ]);

    expect(adapter.draftCalls, 1);
  });

  test(
    'an anonymous photo goes to /photos with the draftId as a query '
    'parameter — the same one-request path a signed-in photo takes',
    () async {
      final adapter = _FakeMediaAdapter();
      final apiDio = Dio(BaseOptions(baseUrl: 'https://api.example'))
        ..httpClientAdapter = adapter;
      final uploader = ApiListingMediaUploader(
        MobileMediaApi(apiDio),
        Dio()..httpClientAdapter = _AnyOkAdapter(),
        apiDio,
        isAnonymous: true,
      );

      final result = await uploader.upload(
        asset(type: ListingMediaType.image),
        onProgress: (_) {},
        cancellation: ListingUploadCancellation(),
      );

      expect(result.publicUrl, 'https://media.example/photo');
      expect(adapter.queries['/api/mobile/v1/media/photos'], {
        'draftId': 'draft-fixed-id',
      });
      expect(
        adapter.requests.containsKey('/api/mobile/v1/media/presign'),
        isFalse,
      );
    },
  );

  test('a signed-in photo goes to /photos without a draftId', () async {
    final adapter = _FakeMediaAdapter();
    final apiDio = Dio(BaseOptions(baseUrl: 'https://api.example'))
      ..httpClientAdapter = adapter;
    final uploader = ApiListingMediaUploader(
      MobileMediaApi(apiDio),
      Dio()..httpClientAdapter = _AnyOkAdapter(),
      apiDio,
      isAnonymous: false,
    );

    await uploader.upload(
      asset(type: ListingMediaType.image),
      onProgress: (_) {},
      cancellation: ListingUploadCancellation(),
    );

    expect(adapter.draftCalls, 0);
    expect(adapter.queries['/api/mobile/v1/media/photos'], isEmpty);
  });

  test('an anonymous discard carries the draftId', () async {
    final adapter = _FakeMediaAdapter();
    final apiDio = Dio(BaseOptions(baseUrl: 'https://api.example'))
      ..httpClientAdapter = adapter;
    final uploader = ApiListingMediaUploader(
      MobileMediaApi(apiDio),
      Dio()..httpClientAdapter = _AnyOkAdapter(),
      apiDio,
      isAnonymous: true,
    );

    await uploader.discard('https://media.example/p');

    expect(adapter.requests['/api/mobile/v1/media/discard'], {
      'publicUrl': 'https://media.example/p',
      'draftId': 'draft-fixed-id',
    });
  });

  test('a trim range on the asset is threaded through to confirm', () async {
    final adapter = _FakeMediaAdapter();
    final apiDio = Dio(BaseOptions(baseUrl: 'https://api.example'))
      ..httpClientAdapter = adapter;
    final uploader = ApiListingMediaUploader(
      MobileMediaApi(apiDio),
      Dio()..httpClientAdapter = _AnyOkAdapter(),
      apiDio,
      isAnonymous: false,
    );

    await uploader.upload(
      asset(trimStartSeconds: 10, trimEndSeconds: 70),
      onProgress: (_) {},
      cancellation: ListingUploadCancellation(),
    );

    expect(
      adapter.requests['/api/mobile/v1/media/confirm']?['trimStartSeconds'],
      10,
    );
    expect(
      adapter.requests['/api/mobile/v1/media/confirm']?['trimEndSeconds'],
      70,
    );
  });
}

/// Fakes the mobile media endpoints well enough to exercise
/// [ApiListingMediaUploader]'s own logic (draft minting/caching, draftId
/// and trim threading) without a real backend — same pattern as
/// session_refresh_interceptor_test.dart's HttpClientAdapter fake.
final class _FakeMediaAdapter implements HttpClientAdapter {
  _FakeMediaAdapter({this.draftDelay = Duration.zero});

  final Duration draftDelay;
  int draftCalls = 0;

  /// The last decoded JSON body sent to each path, keyed by that path.
  final Map<String, Map<String, dynamic>?> requests = {};

  /// The query parameters sent to each path.
  final Map<String, Map<String, dynamic>> queries = {};

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    queries[options.path] = Map.of(options.queryParameters);
    if (options.path.endsWith('/media/photos')) {
      await requestStream?.drain<void>();
      return _json({
        'publicUrl': 'https://media.example/photo',
        'width': 1024,
        'height': 768,
      });
    }
    Map<String, dynamic>? body;
    if (requestStream != null) {
      final bytes = await requestStream.expand((chunk) => chunk).toList();
      if (bytes.isNotEmpty) {
        body = jsonDecode(utf8.decode(bytes)) as Map<String, dynamic>;
      }
    }
    requests[options.path] = body;

    if (options.path.endsWith('/media/draft')) {
      draftCalls += 1;
      if (draftDelay > Duration.zero) await Future<void>.delayed(draftDelay);
      return _json({'draftId': 'draft-fixed-id'});
    }
    if (options.path.endsWith('/media/presign')) {
      return _json({
        'uploadUrl': 'https://upload.example/u',
        'publicUrl': 'https://media.example/p',
      });
    }
    if (options.path.endsWith('/media/confirm')) {
      return _json({
        'publicUrl': body?['publicUrl'] ?? 'https://media.example/p',
      });
    }
    if (options.path.endsWith('/media/discard')) {
      return ResponseBody.fromString('', 204);
    }
    return ResponseBody.fromString('{}', 404);
  }

  ResponseBody _json(Map<String, Object?> data) => ResponseBody.fromString(
    jsonEncode(data),
    200,
    headers: {
      Headers.contentTypeHeader: ['application/json'],
    },
  );

  @override
  void close({bool force = false}) {}
}

/// Stands in for the direct-to-S3 (or local) PUT step — [ApiListingMediaUploader]
/// just needs this to succeed; its response content is never inspected.
final class _AnyOkAdapter implements HttpClientAdapter {
  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async => ResponseBody.fromString('', 200);

  @override
  void close({bool force = false}) {}
}
