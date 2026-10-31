import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';
import 'dart:ui' as ui;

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
  TestWidgetsFlutterBinding.ensureInitialized();
  late Directory dir;
  late File image;
  late File cover;
  setUp(() async {
    dir = await Directory.systemTemp.createTemp('logo-cover-');
    image = File('${dir.path}/brand.png')
      ..writeAsBytesSync(await _png(400, 400));
    cover = File('${dir.path}/banner.png')
      ..writeAsBytesSync(await _png(2020, 646));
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
        await entry.value(backend, cover, false);
        expect(backend.presign!['mediaType'], 'COVER');
        expect(backend.confirm!['mediaType'], 'COVER');
      },
    );

    test(
      '${entry.key}: the type comes from the bytes, not the name — a PNG named .jpg goes as image/png',
      () async {
        final misnamed = File('${dir.path}/cover.jpg')
          ..writeAsBytesSync(await _png(2020, 646));
        final backend = _Backend();
        await entry.value(backend, misnamed, false);
        expect(backend.presign!['contentType'], 'image/png');
        expect(backend.putContentType, 'image/png');
      },
    );

    test(
      '${entry.key}: a logo under 120 px, a small or non-banner cover → refused with its code, no request',
      () async {
        final cases = <String, (int, int, bool)>{
          'media.image_dimensions': (100, 400, true),
          'media.cover_dimensions': (1000, 320, false),
          'media.cover_ratio': (1600, 1200, false),
        };
        for (final MapEntry(key: code, value: (w, h, isLogo))
            in cases.entries) {
          final file = File('${dir.path}/$code.png')
            ..writeAsBytesSync(await _png(w, h));
          final backend = _Backend();
          final result = await entry.value(backend, file, isLogo);
          expect(
            (result as Failure<String>).failure.code,
            code,
            reason: '$w×$h',
          );
          expect(backend.presign, isNull, reason: '$code: nothing is sent');
        }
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
        final result = await entry.value(backend, cover, false);
        expect(
          (result as Failure<String>).failure.code,
          'media.cover_dimensions',
        );
      },
    );
  }
}

const _pngHeader = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];

/// A real PNG of the given size (the app reads the size from the file's header).
Future<List<int>> _png(int width, int height) async {
  final recorder = ui.PictureRecorder();
  ui.Canvas(recorder).drawRect(
    ui.Rect.fromLTWH(0, 0, width.toDouble(), height.toDouble()),
    ui.Paint()..color = const ui.Color(0xFF3366CC),
  );
  final picture = recorder.endRecording();
  final rendered = await picture.toImage(width, height);
  final data = await rendered.toByteData(format: ui.ImageByteFormat.png);
  rendered.dispose();
  picture.dispose();
  return data!.buffer.asUint8List();
}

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
