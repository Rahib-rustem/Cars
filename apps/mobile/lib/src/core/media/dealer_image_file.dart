import 'dart:io';
import 'dart:ui' as ui;

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';

/// A dealer logo or cover is at most this big — the server's ListingMediaLimits.MAX_IMAGE_BYTES.
const maxDealerImageBytes = 10 * 1024 * 1024;

/// The server's numbers (ListingMediaLimits, DealerImageStandard) — the same as web's LOGO_MEDIA /
/// COVER_MEDIA in packages/shared/src/media/validateDealerImageFile.ts.
const minLogoEdgePx = 120;
const minCoverWidthPx = 1010;
const minCoverHeightPx = 323;
const maxImageEdgePx = 10000;
const maxImagePixels = 40000000;
const coverRatio = 2020 / 646;
const coverRatioTolerance = 0.05;

/// The image type from the file's own first bytes (never its name): JPEG, PNG or WebP, else null.
String? sniffImageContentType(List<int> header) {
  if (header.length >= 3 &&
      header[0] == 0xFF &&
      header[1] == 0xD8 &&
      header[2] == 0xFF) {
    return 'image/jpeg';
  }
  if (header.length >= 8 &&
      header[0] == 0x89 &&
      header[1] == 0x50 &&
      header[2] == 0x4E &&
      header[3] == 0x47) {
    return 'image/png';
  }
  if (header.length >= 12 &&
      String.fromCharCodes(header.sublist(0, 4)) == 'RIFF' &&
      String.fromCharCodes(header.sublist(8, 12)) == 'WEBP') {
    return 'image/webp';
  }
  return null;
}

/// What the app can tell about a picked logo/cover before any request: an empty, oversized or
/// non-image file, a logo under 120 px, a cover under 1010×323 or not the 2020:646 banner shape
/// answers at once with the server's own error code. The server checks all of it again.
sealed class DealerImageCheck {
  const DealerImageCheck();
}

final class DealerImageOk extends DealerImageCheck {
  const DealerImageOk(this.contentType, this.sizeBytes);

  final String contentType;
  final int sizeBytes;
}

final class DealerImageRefused extends DealerImageCheck {
  const DealerImageRefused(this.code);

  final String code;
}

Future<DealerImageCheck> checkDealerImageFile(
  File file, {
  required bool isLogo,
}) async {
  final size = await file.length();
  if (size == 0) return const DealerImageRefused('media.decode_failed');
  if (size > maxDealerImageBytes) {
    return const DealerImageRefused('media.image_too_large');
  }
  final header = await file
      .openRead(0, 12)
      .fold<List<int>>(<int>[], (bytes, chunk) => bytes..addAll(chunk));
  final type = sniffImageContentType(header);
  if (type == null) return const DealerImageRefused('media.unsupported_type');
  final dimensions = await readImageSize(file);
  if (dimensions == null)
    return const DealerImageRefused('media.decode_failed');
  final refusal = isLogo
      ? logoSizeRefusal(dimensions.width, dimensions.height)
      : coverSizeRefusal(dimensions.width, dimensions.height);
  if (refusal != null) return DealerImageRefused(refusal);
  return DealerImageOk(type, size);
}

/// Width and height from the file's header (no full decode), or null when it is not readable.
Future<({int width, int height})?> readImageSize(File file) async {
  ui.ImmutableBuffer? buffer;
  ui.ImageDescriptor? descriptor;
  try {
    buffer = await ui.ImmutableBuffer.fromFilePath(file.path);
    descriptor = await ui.ImageDescriptor.encoded(buffer);
    return (width: descriptor.width, height: descriptor.height);
  } catch (_) {
    return null;
  } finally {
    descriptor?.dispose();
    buffer?.dispose();
  }
}

/// The server's logo rule: short edge ≥ 120, each edge ≤ 10000, ≤ 40 MP.
String? logoSizeRefusal(int width, int height) {
  final shortEdge = width < height ? width : height;
  final longEdge = width > height ? width : height;
  if (shortEdge < minLogoEdgePx ||
      longEdge > maxImageEdgePx ||
      width * height > maxImagePixels) {
    return 'media.image_dimensions';
  }
  return null;
}

/// The server's cover rule: ≥ 1010×323, each edge ≤ 10000, ≤ 40 MP, ratio 2020:646 ± 5 %.
/// The header gives the stored sides; a photo with an EXIF rotation is shown turned, which only
/// the server reads — so the sides are judged either way round here, and a cover is never refused
/// in the app that the server would take (the server still refuses a really portrait one).
String? coverSizeRefusal(int width, int height) {
  final wide = width > height ? width : height;
  final narrow = width > height ? height : width;
  if (wide < minCoverWidthPx ||
      narrow < minCoverHeightPx ||
      wide > maxImageEdgePx ||
      width * height > maxImagePixels) {
    return 'media.cover_dimensions';
  }
  if ((wide / narrow - coverRatio).abs() > coverRatio * coverRatioTolerance) {
    return 'media.cover_ratio';
  }
  return null;
}

/// The reason a logo/cover was refused — by this app's own check or by the server's code — or
/// null when the code is not a media one (the screen then shows its general message).
String? dealerImageErrorMessage(AppLocalizations l10n, String code) =>
    switch (code) {
      'media.image_too_large' => l10n.mediaImageTooLargeError,
      'media.unsupported_type' => l10n.mediaUnsupportedTypeError,
      'media.decode_failed' => l10n.mediaDecodeFailedError,
      'media.image_dimensions' => l10n.mediaLogoDimensionsError,
      'media.cover_dimensions' => l10n.mediaCoverDimensionsError,
      'media.cover_ratio' => l10n.mediaCoverRatioError,
      'media.duplicate_image' => l10n.mediaDuplicateImageError,
      _ => null,
    };
