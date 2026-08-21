import 'dart:io';

enum BusinessDocumentValidationError {
  invalidType,
  empty,
  tooLarge,
  invalidPdf,
}

final class BusinessDocumentValidator {
  const BusinessDocumentValidator._();

  static const maximumBytes = 3 * 1024 * 1024;
  static const _pdfSignature = [0x25, 0x50, 0x44, 0x46, 0x2D];

  static Future<BusinessDocumentValidationError?> validate(File file) async {
    if (!file.path.toLowerCase().endsWith('.pdf')) {
      return BusinessDocumentValidationError.invalidType;
    }
    final size = await file.length();
    if (size == 0) return BusinessDocumentValidationError.empty;
    if (size > maximumBytes) {
      return BusinessDocumentValidationError.tooLarge;
    }

    final handle = await file.open();
    try {
      final signature = await handle.read(_pdfSignature.length);
      if (signature.length != _pdfSignature.length) {
        return BusinessDocumentValidationError.invalidPdf;
      }
      for (var index = 0; index < _pdfSignature.length; index++) {
        if (signature[index] != _pdfSignature[index]) {
          return BusinessDocumentValidationError.invalidPdf;
        }
      }
      return null;
    } finally {
      await handle.close();
    }
  }
}
