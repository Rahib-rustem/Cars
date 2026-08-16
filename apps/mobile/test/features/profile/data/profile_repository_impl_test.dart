import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/profile/data/profile_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/profile/data/profile_repository_impl.dart';
import 'package:avtoline_mobile/src/features/profile/domain/account_profile.dart';

void main() {
  test(
    'maps a complete profile and blanks out empty optional fields',
    () async {
      final repository = ProfileRepositoryImpl(
        _Remote(
          profile: AccountSummaryResponse(
            userId: 7,
            phone: '+994501234567',
            role: AccountSummaryResponseRoleEnum.DEALER,
            email: '  ',
            firstName: ' Rahib ',
            lastName: null,
            activeListings: 3,
            pendingListings: 1,
            totalListings: 4,
            canDeleteAccount: true,
          ),
        ),
        const FailureMapper(),
      );

      final result = await repository.getProfile();

      final profile = (result as Success<AccountProfile>).value;
      expect(profile.id, 7);
      expect(profile.role, 'DEALER');
      expect(
        profile.email,
        isNull,
        reason: 'blank email must not surface as a value',
      );
      expect(profile.firstName, 'Rahib');
      expect(profile.canDeleteAccount, isTrue);
      expect(
        profile.isDealer,
        isFalse,
        reason: 'role alone is not enough — a DEALER role with no linked '
            'dealer record (dealerId null) is a real, distinct backend '
            'state, not a bug to paper over',
      );
    },
  );

  test(
    'maps the dealer identity fields — the exact data an already-approved '
    'dealer needs to see instead of a generic buyer screen',
    () async {
      final repository = ProfileRepositoryImpl(
        _Remote(
          profile: AccountSummaryResponse(
            userId: 3572,
            phone: '+994123612964',
            role: AccountSummaryResponseRoleEnum.DEALER,
            dealerId: 169,
            companyName: 'Berlin Avto Test',
            businessType: AccountSummaryResponseBusinessTypeEnum.SHOWROOM,
            dealerVerified: true,
          ),
        ),
        const FailureMapper(),
      );

      final profile =
          (await repository.getProfile() as Success<AccountProfile>).value;

      expect(profile.isDealer, isTrue);
      expect(profile.dealerId, 169);
      expect(profile.companyName, 'Berlin Avto Test');
      expect(profile.businessType, 'SHOWROOM');
      expect(profile.dealerVerified, isTrue);
    },
  );

  test('rejects a profile response missing an id or phone', () async {
    final repository = ProfileRepositoryImpl(
      _Remote(profile: AccountSummaryResponse(phone: '+994501234567')),
      const FailureMapper(),
    );

    final result = await repository.getProfile();

    expect(result, isA<Failure<AccountProfile>>());
    expect(
      (result as Failure<AccountProfile>).failure,
      isA<UnexpectedFailure>(),
    );
  });

  test('maps a remote failure on updateProfile instead of throwing', () async {
    final repository = ProfileRepositoryImpl(
      _Remote(updateError: StateError('boom')),
      const FailureMapper(),
    );

    final result = await repository.updateProfile(
      const AccountProfileDraft(firstName: 'A', lastName: 'B', email: 'a@b.co'),
    );

    expect(result, isA<Failure<AccountProfile>>());
  });

  test('trims the update draft before sending it to the remote', () async {
    final remote = _Remote(
      profile: AccountSummaryResponse(userId: 1, phone: '+994501234567'),
    );
    final repository = ProfileRepositoryImpl(remote, const FailureMapper());

    await repository.updateProfile(
      const AccountProfileDraft(
        firstName: ' Rahib ',
        lastName: ' Rustəm ',
        email: ' a@b.co ',
      ),
    );

    expect(remote.lastUpdateRequest?.firstName, 'Rahib');
    expect(remote.lastUpdateRequest?.lastName, 'Rustəm');
    expect(remote.lastUpdateRequest?.email, 'a@b.co');
  });

  test('deleteAccount trims the code and surfaces remote failures', () async {
    final remote = _Remote(deleteError: StateError('bad code'));
    final repository = ProfileRepositoryImpl(remote, const FailureMapper());

    final result = await repository.deleteAccount(' 123456 ');

    expect(remote.lastDeleteCode, '123456');
    expect(result, isA<Failure<void>>());
  });
}

final class _Remote implements ProfileRemoteDataSource {
  _Remote({this.profile, this.updateError, this.deleteError});

  final AccountSummaryResponse? profile;
  final Object? updateError;
  final Object? deleteError;
  AccountProfileUpdateRequest? lastUpdateRequest;
  String? lastDeleteCode;

  @override
  Future<AccountSummaryResponse> getProfile() async => profile!;

  @override
  Future<AccountSummaryResponse> updateProfile(
    AccountProfileUpdateRequest request,
  ) async {
    lastUpdateRequest = request;
    if (updateError != null) throw updateError!;
    return profile!;
  }

  @override
  Future<void> sendDeletionOtp() async {}

  @override
  Future<void> deleteAccount(String code) async {
    lastDeleteCode = code;
    if (deleteError != null) throw deleteError!;
  }
}
