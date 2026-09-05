import 'dart:io';

import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application.dart';

abstract interface class BusinessApplicationRepository {
  /// Null when the caller has never applied.
  Future<Result<BusinessApplication?>> getApplication();

  Future<Result<BusinessApplication>> submit(BusinessApplicationDraft draft);

  /// Same presign → PUT → confirm dance as the salon profile's logo/cover
  /// upload — a fresh public URL, not yet attached to anything server-side
  /// until it's included in a `submit()` call.
  Future<Result<String>> uploadImage(File file, {required bool isLogo});
}
