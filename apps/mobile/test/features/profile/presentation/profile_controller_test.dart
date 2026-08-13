import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/profile/domain/account_profile.dart';
import 'package:avtoline_mobile/src/features/profile/domain/profile_repository.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/profile_controller.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/profile_validator.dart';

void main() {
  const profile = AccountProfile(
    id: 7,
    phone: '+994501112233',
    role: 'BUYER',
    activeListings: 1,
    pendingListings: 2,
    totalListings: 3,
    canDeleteAccount: true,
  );

  test('loads and saves normalized profile through repository', () async {
    final repository = _FakeProfileRepository(profile);
    final controller = ProfileController(repository);

    await controller.load();
    expect(controller.profile, profile);

    final saved = await controller.save(
      const AccountProfileDraft(
        firstName: ' Aylin ',
        lastName: ' Əliyeva ',
        email: ' aylin@example.com ',
      ),
    );
    expect(saved, isTrue);
    expect(repository.lastDraft?.email.trim(), 'aylin@example.com');
  });

  test('keeps current profile when update fails', () async {
    final repository = _FakeProfileRepository(profile)..failUpdate = true;
    final controller = ProfileController(repository);
    await controller.load();

    final saved = await controller.save(
      const AccountProfileDraft(firstName: '', lastName: '', email: ''),
    );

    expect(saved, isFalse);
    expect(controller.profile, profile);
    expect(controller.failure?.code, 'auth.email_in_use');
  });

  test(
    'validator accepts blank optional email and rejects malformed email',
    () {
      const validator = ProfileValidator();
      expect(validator.email(''), isNull);
      expect(validator.email('person@example.com'), isNull);
      expect(validator.email('invalid'), 'validation.email');
      expect(
        validator.name(List.filled(81, 'a').join()),
        'profile.name_too_long',
      );
    },
  );
}

final class _FakeProfileRepository implements ProfileRepository {
  _FakeProfileRepository(this.value);

  final AccountProfile value;
  bool failUpdate = false;
  AccountProfileDraft? lastDraft;

  @override
  Future<Result<AccountProfile>> getProfile() async => Success(value);

  @override
  Future<Result<AccountProfile>> updateProfile(
    AccountProfileDraft draft,
  ) async {
    lastDraft = draft;
    if (failUpdate) {
      return const Failure(
        ServerFailure(code: 'auth.email_in_use', statusCode: 400),
      );
    }
    return Success(value);
  }
}
