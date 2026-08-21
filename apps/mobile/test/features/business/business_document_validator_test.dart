import 'dart:io';

import 'package:avtoline_mobile/src/features/business/domain/business_document_validator.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  late Directory directory;

  setUp(() async {
    directory = await Directory.systemTemp.createTemp('business-document-');
  });

  tearDown(() async {
    await directory.delete(recursive: true);
  });

  Future<File> write(String name, List<int> bytes) =>
      File('${directory.path}/$name').writeAsBytes(bytes);

  test('accepts a valid PDF extension case-insensitively', () async {
    final file = await write('certificate.PDF', '%PDF-1.7\n%%EOF'.codeUnits);
    expect(await BusinessDocumentValidator.validate(file), isNull);
  });

  test('rejects images and other extensions', () async {
    final file = await write('certificate.png', '%PDF-1.7'.codeUnits);
    expect(
      await BusinessDocumentValidator.validate(file),
      BusinessDocumentValidationError.invalidType,
    );
  });

  test('rejects an empty PDF', () async {
    final file = await write('certificate.pdf', const []);
    expect(
      await BusinessDocumentValidator.validate(file),
      BusinessDocumentValidationError.empty,
    );
  });

  test('rejects a renamed image with PDF extension', () async {
    final file = await write('certificate.pdf', [0x89, 0x50, 0x4E, 0x47]);
    expect(
      await BusinessDocumentValidator.validate(file),
      BusinessDocumentValidationError.invalidPdf,
    );
  });

  test('accepts exactly 3 MB', () async {
    final file = await write('certificate.pdf', '%PDF-'.codeUnits);
    final handle = await file.open(mode: FileMode.append);
    await handle.setPosition(BusinessDocumentValidator.maximumBytes - 1);
    await handle.writeByte(0);
    await handle.close();
    expect(await BusinessDocumentValidator.validate(file), isNull);
  });

  test('rejects more than 3 MB', () async {
    final file = await write('certificate.pdf', '%PDF-'.codeUnits);
    final handle = await file.open(mode: FileMode.append);
    await handle.setPosition(BusinessDocumentValidator.maximumBytes);
    await handle.writeByte(0);
    await handle.close();
    expect(
      await BusinessDocumentValidator.validate(file),
      BusinessDocumentValidationError.tooLarge,
    );
  });
}
