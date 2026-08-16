import 'dart:io';

import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application.dart';

abstract interface class BusinessApplicationRepository {
  /// Null when the caller has never applied.
  Future<Result<BusinessApplication?>> getApplication();

  Future<Result<BusinessApplication>> submit(BusinessApplicationDraft draft);

  /// Uploads one supporting document (company registration certificate,
  /// tax document, etc.) and returns its public URL for [submit]'s
  /// `documents` list.
  Future<Result<String>> uploadDocument(File file);
}
