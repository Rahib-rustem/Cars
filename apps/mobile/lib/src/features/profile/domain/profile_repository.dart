import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/profile/domain/account_profile.dart';

abstract interface class ProfileRepository {
  Future<Result<AccountProfile>> getProfile();
  Future<Result<AccountProfile>> updateProfile(AccountProfileDraft draft);
  Future<Result<void>> sendDeletionOtp();
  Future<Result<void>> deleteAccount(String code);
}
