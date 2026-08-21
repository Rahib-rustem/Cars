import 'dart:io';

import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/salon/domain/salon_profile.dart';

abstract interface class SalonRepository {
  Future<Result<DealerSalon>> getSalon();

  Future<Result<DealerSalon>> saveDraft(SalonProfile data);

  Future<Result<DealerSalon>> submit(SalonProfile data);

  Future<Result<DealerSalon>> activate();

  Future<Result<DealerSalon>> deactivate();

  /// Uploads a logo or cover photo and returns its public URL — same
  /// presign/confirm pipeline as listing photos. [isLogo] only identifies the
  /// destination field; both logo and cover use the backend's `IMAGE` type.
  Future<Result<String>> uploadImage(File file, {required bool isLogo});
}
