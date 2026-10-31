import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/media/dealer_image_file.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/business/data/business_application_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/business/data/business_application_repository_impl.dart';
import 'package:avtoline_mobile/src/features/salon/data/salon_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/salon/data/salon_repository_impl.dart';

/// Logo / cover upload from the app (business application + salon profile), through a real Dio
/// and the generated MobileMediaApi (docs/flows/media/CASES.md MEDIA-MOB-03x, MEDIA-PARITY-004).
void main() {
  late Directory dir;
  late File image;
  setUp(() async {
    dir = await Directory.systemTemp.createTemp('logo-cover-');
    image = File('${dir.path}/brand.png')
      ..writeAsBytesSync([..._pngHeader, ...List.filled(504, 1)]);
  });
  tearDown(() => dir.delete(recursive: true));

  final uploaders =
      <String, Future<Result<String>> Function(_Backend, File, bool)>{
        'business application': (b, f, logo) =>
            BusinessApplicationRepositoryImpl(
              _NoRemote(),
              MobileMediaApi(_dio(b)),
              _dio(b),
              const FailureMapper(),
            ).uploadImage(f, isLogo: logo),
        'salon profile': (b, f, logo) => SalonRepositoryImpl(
          _NoSalonRemote(),
          MobileMediaApi(_dio(b)),
          _dio(b),
          const FailureMapper(),
        ).uploadImage(f, isLogo: logo),
      };

  for (final entry in uploaders.entries) {
    test(
      '${entry.key}: logo goes presign → PUT → confirm as LOGO and returns the confirmed URL',
      () async {
        final backend = _Backend();
        final result = await entry.value(backend, image, true);
        expect(result, isA<Success<String>>());
        expect(
          (result as Success<String>).value,
          'https://cdn.test/uploads/7/photos/x.png',
        );
        expect(backend.presign!['mediaType'], 'LOGO');
        expect(backend.presign!['contentType'], 'image/png');
        expect(backend.confirm!['mediaType'], 'LOGO');
        expect(backend.putContentType, 'image/png');
      },
    );

    test(
      '${entry.key}: a refused confirm comes back as a Failure, not a URL',
      () async {
        final backend = _Backend()..confirmStatus = 400;
        final result = await entry.value(backend, image, true);
        expect(result, isA<Failure<String>>());
      },
    );

    test(
      '${entry.key}: a cover is uploaded under the cover rules (COVER, like web) — MEDIA-PARITY-004 fixed',
      () async {
        final backend = _Backend();
        await entry.value(backend, image, false);
        expect(backend.presign!['mediaType'], 'COVER');
        expect(backend.confirm!['mediaType'], 'COVER');
      },
    );

    test(
      '${entry.key}: the type comes from the bytes, not the name — a WebP named .png goes as image/webp',
      () async {
        final webp = File('${dir.path}/cover.png')
          ..writeAsBytesSync([
            ...'RIFF'.codeUnits,
            0,
            0,
            0,
            0,
            ...'WEBP'.codeUnits,
            ...List.filled(64, 2),
          ]);
        final backend = _Backend();
        await entry.value(backend, webp, false);
        expect(backend.presign!['contentType'], 'image/webp');
        expect(backend.putContentType, 'image/webp');
      },
    );

    test(
      '${entry.key}: over 10 MB, empty or not an image → refused with its code, no request at all',
      () async {
        final cases = <String, List<int>>{
          'media.image_too_large': [
            ..._pngHeader,
            ...List.filled(maxDealerImageBytes, 0),
          ],
          'media.decode_failed': const [],
          'media.unsupported_type': '%PDF-1.7 not an image'.codeUnits,
        };
        for (final MapEntry(key: code, value: bytes) in cases.entries) {
          final file = File('${dir.path}/$code.jpg')..writeAsBytesSync(bytes);
          final backend = _Backend();
          final result = await entry.value(backend, file, false);
          expect(result, isA<Failure<String>>(), reason: code);
          final failure = (result as Failure<String>).failure;
          expect(failure, isA<ValidationFailure>(), reason: code);
          expect(failure.code, code);
          expect(backend.presign, isNull, reason: '$code: nothing is sent');
        }
      },
    );

    test(
      "${entry.key}: the server's refusal keeps its code (shown as the reason)",
      () async {
        final backend = _Backend()..confirmStatus = 400;
        final result = await entry.value(backend, image, false);
        expect(
          (result as Failure<String>).failure.code,
          'media.cover_dimensions',
        );
      },
    );
  }
}

const _pngHeader = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];

Dio _dio(_Backend backend) =>
    Dio(BaseOptions(baseUrl: 'https://api.test'))..httpClientAdapter = backend;

final class _Backend implements HttpClientAdapter {
  Map<String, Object?>? presign;
  Map<String, Object?>? confirm;
  String? putContentType;
  int confirmStatus = 200;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    if (options.method == 'PUT') {
      putContentType = '${options.headers[Headers.contentTypeHeader]}';
      if (requestStream != null) await requestStream.drain<void>();
      return ResponseBody.fromString('', 200);
    }
    final data = options.data is String
        ? jsonDecode(options.data as String)
        : options.data;
    final body = (data as Map).cast<String, Object?>();
    const url = 'https://cdn.test/uploads/7/photos/x.png';
    if (options.path.endsWith('/presign')) {
      presign = body;
      return _json(200, {'uploadUrl': 'https://s3.test/x', 'publicUrl': url});
    }
    confirm = body;
    return confirmStatus == 200
        ? _json(200, {'uploadUrl': url, 'publicUrl': url})
        : _json(confirmStatus, {
            'status': confirmStatus,
            'code': 'media.cover_dimensions',
          });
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

final class _NoRemote implements BusinessApplicationRemoteDataSource {
  @override
  dynamic noSuchMethod(Invocation invocation) => throw UnimplementedError();
}

final class _NoSalonRemote implements SalonRemoteDataSource {
  @override
  dynamic noSuchMethod(Invocation invocation) => throw UnimplementedError();
}
