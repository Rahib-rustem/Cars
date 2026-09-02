import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application.dart';

abstract interface class BusinessApplicationRepository {
  /// Null when the caller has never applied.
  Future<Result<BusinessApplication?>> getApplication();

  Future<Result<BusinessApplication>> submit(BusinessApplicationDraft draft);
}
