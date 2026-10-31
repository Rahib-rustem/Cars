import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/core/media/dealer_image_file.dart';

/// Logo/cover: the type from the bytes, and every media refusal shown with its own reason
/// (docs/flows/media/CASES.md MEDIA-MOB-03x) instead of the screen's general error.
void main() {
  test('sniff: JPEG, PNG, WebP by their bytes; anything else → null', () {
    expect(sniffImageContentType([0xFF, 0xD8, 0xFF, 0xE0]), 'image/jpeg');
    expect(
      sniffImageContentType([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
      'image/png',
    );
    expect(
      sniffImageContentType([
        ...'RIFF'.codeUnits,
        0,
        0,
        0,
        0,
        ...'WEBP'.codeUnits,
      ]),
      'image/webp',
    );
    expect(sniffImageContentType('%PDF-1.7'.codeUnits), isNull);
    expect(
      sniffImageContentType([
        ...'RIFF'.codeUnits,
        0,
        0,
        0,
        0,
        ...'AVI '.codeUnits,
      ]),
      isNull,
    );
    expect(sniffImageContentType(const []), isNull);
  });

  for (final locale in const ['az', 'en', 'ru']) {
    test(
      '$locale: every media code has its own message; other codes fall through',
      () {
        final l10n = lookupAppLocalizations(Locale(locale));
        const codes = [
          'media.image_too_large',
          'media.unsupported_type',
          'media.decode_failed',
          'media.image_dimensions',
          'media.cover_dimensions',
          'media.cover_ratio',
          'media.duplicate_image',
        ];
        final messages = codes
            .map((c) => dealerImageErrorMessage(l10n, c))
            .toList();
        expect(messages, everyElement(isNotNull));
        expect(
          messages.toSet(),
          hasLength(codes.length),
          reason: 'each reason reads differently',
        );
        expect(dealerImageErrorMessage(l10n, 'network.unavailable'), isNull);
      },
    );
  }
}
