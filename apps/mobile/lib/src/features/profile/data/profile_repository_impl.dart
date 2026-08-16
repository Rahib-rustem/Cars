import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/profile/data/profile_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/profile/domain/account_profile.dart';
import 'package:avtoline_mobile/src/features/profile/domain/profile_repository.dart';

final class ProfileRepositoryImpl implements ProfileRepository {
  const ProfileRepositoryImpl(this._remote, this._failureMapper);

  final ProfileRemoteDataSource _remote;
  final FailureMapper _failureMapper;

  @override
  Future<Result<AccountProfile>> getProfile() =>
      _guard(() async => _map(await _remote.getProfile()));

  @override
  Future<Result<AccountProfile>> updateProfile(AccountProfileDraft draft) =>
      _guard(
        () async => _map(
          await _remote.updateProfile(
            AccountProfileUpdateRequest(
              firstName: draft.firstName.trim(),
              lastName: draft.lastName.trim(),
              email: draft.email.trim(),
            ),
          ),
        ),
      );

  @override
  Future<Result<void>> sendDeletionOtp() => _guardVoid(_remote.sendDeletionOtp);

  @override
  Future<Result<void>> deleteAccount(String code) =>
      _guardVoid(() => _remote.deleteAccount(code.trim()));

  Future<Result<AccountProfile>> _guard(
    Future<AccountProfile> Function() operation,
  ) async {
    try {
      return Success(await operation());
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  Future<Result<void>> _guardVoid(Future<void> Function() operation) async {
    try {
      await operation();
      return const Success(null);
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  AccountProfile _map(AccountSummaryResponse source) {
    final id = source.userId;
    final phone = source.phone?.trim();
    if (id == null || phone == null || phone.isEmpty) {
      throw const FormatException('Invalid profile response');
    }
    return AccountProfile(
      id: id,
      phone: phone,
      role: source.role?.name ?? 'BUYER',
      email: _optional(source.email),
      firstName: _optional(source.firstName),
      lastName: _optional(source.lastName),
      activeListings: source.activeListings ?? 0,
      pendingListings: source.pendingListings ?? 0,
      totalListings: source.totalListings ?? 0,
      canDeleteAccount: source.canDeleteAccount ?? false,
      dealerId: source.dealerId,
      companyName: _optional(source.companyName),
      businessType: source.businessType?.name,
      dealerVerified: source.dealerVerified ?? false,
    );
  }

  String? _optional(String? value) {
    final normalized = value?.trim();
    return normalized == null || normalized.isEmpty ? null : normalized;
  }
}
