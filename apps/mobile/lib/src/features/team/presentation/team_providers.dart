import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/network/network_providers.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/team/data/team_repository_impl.dart';
import 'package:avtoline_mobile/src/features/team/domain/team_models.dart';
import 'package:avtoline_mobile/src/features/team/domain/team_repository.dart';

final teamRepositoryProvider = Provider<TeamRepository>(
  (ref) => TeamRepositoryImpl(MobileTeamApi(ref.watch(dioProvider)), const FailureMapper()),
);

/// My role in my salon — only to hide what I cannot use (the server checks every action).
/// `null` for a non-dealer, while loading, or if it could not be read (then nothing extra is shown).
final myTeamRoleProvider = FutureProvider.autoDispose<TeamRole?>((ref) async {
  final role = ref.watch(sessionControllerProvider.select((s) => s.user?.role));
  if (role != 'DEALER') return null;
  final result = await ref.watch(teamRepositoryProvider).team();
  return switch (result) {
    Success(value: final team) => team.myRole,
    Failure() => null,
  };
});
