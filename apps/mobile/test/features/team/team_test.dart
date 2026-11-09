import 'package:avtoline_mobile_api/avtoline_mobile_api.dart' as api;
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/team/data/team_repository_impl.dart';
import 'package:avtoline_mobile/src/features/team/domain/team_models.dart';
import 'package:avtoline_mobile/src/features/team/domain/team_repository.dart';
import 'package:avtoline_mobile/src/features/team/presentation/team_providers.dart';
import 'package:avtoline_mobile/src/features/team/presentation/team_screen.dart';

/// Phase 4 on mobile — the same team rules as web's TeamView.
void main() {
  Team team(TeamRole me) => Team(
    myRole: me,
    maxMembers: 10,
    members: const [
      TeamMember(userId: 1, name: 'Sahib', phone: '+994501111111', role: TeamRole.owner),
      TeamMember(userId: 2, name: 'Menecer', phone: '+994502222222', role: TeamRole.manager),
      TeamMember(userId: 3, name: 'Satıcı', phone: '+994503333333', role: TeamRole.staff),
    ],
    invitations: const [TeamInvite(id: 9, phone: '+994504444444', role: TeamRole.staff, smsSent: false)],
  );

  Future<_FakeTeam> pump(WidgetTester tester, TeamRole me, int myId) async {
    tester.view.physicalSize = const Size(420, 2400);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final repo = _FakeTeam(team(me));
    final session = SessionController(_NoAuth())
      ..authenticated(AuthUser(id: myId, phone: '+994500000000', role: 'DEALER'));
    await tester.pumpWidget(ProviderScope(
      overrides: [
        teamRepositoryProvider.overrideWithValue(repo),
        sessionControllerProvider.overrideWith((ref) => session),
      ],
      child: MaterialApp(
        locale: const Locale('az'),
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        home: const TeamScreen(),
      ),
    ));
    await tester.pumpAndSettle();
    return repo;
  }

  test('canManage: owner and manager only', () {
    expect(TeamRole.owner.canManage, isTrue);
    expect(TeamRole.manager.canManage, isTrue);
    expect(TeamRole.staff.canManage, isFalse);
  });

  testWidgets('owner: count, failed SMS shown, can invite a manager', (tester) async {
    final repo = await pump(tester, TeamRole.owner, 1);

    expect(find.text('3 / 10'), findsOneWidget);
    expect(find.text('SMS göndərilmədi'), findsOneWidget);
    await tester.tap(find.byKey(const Key('teamInvite')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('inviteRole-MANAGER')), findsOneWidget);
    await tester.enterText(find.byKey(const Key('invitePhone')), '0505555555');
    await tester.tap(find.byKey(const Key('inviteRole-MANAGER')));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Dəvət göndər'));
    await tester.pumpAndSettle();

    expect(repo.invites.single, ('0505555555', TeamRole.manager));
  });

  testWidgets('manager: invites STAFF only', (tester) async {
    await pump(tester, TeamRole.manager, 2);
    await tester.tap(find.byKey(const Key('teamInvite')));
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('inviteRole-MANAGER')), findsNothing);
    expect(find.byKey(const Key('inviteRole-STAFF')), findsOneWidget);
  });

  testWidgets('staff: no invite button', (tester) async {
    await pump(tester, TeamRole.staff, 3);
    expect(find.byKey(const Key('teamInvite')), findsNothing);
  });

  test('repository: team mapping and invite request', () async {
    final requests = <RequestOptions>[];
    final dio = Dio(BaseOptions(baseUrl: 'https://api.test'))
      ..interceptors.add(InterceptorsWrapper(onRequest: (o, h) {
        requests.add(o);
        h.resolve(Response(
          requestOptions: o,
          statusCode: 200,
          data: o.method == 'GET'
              ? {
                  'myRole': 'MANAGER',
                  'maxMembers': 10,
                  'members': [
                    {'userId': 1, 'name': 'Sahib', 'phone': '+994501111111', 'role': 'OWNER'},
                  ],
                  'invitations': [],
                }
              : {'id': 5, 'phone': '+994505555555', 'role': 'STAFF', 'smsSent': true},
        ));
      }));
    final repo = TeamRepositoryImpl(api.MobileTeamApi(dio), const FailureMapper());

    final t = ((await repo.team()) as Success<Team>).value;
    expect(t.myRole, TeamRole.manager);
    expect(t.members.single.role, TeamRole.owner);
    expect(t.taken, 0);

    final inv = ((await repo.invite('0505555555', TeamRole.staff)) as Success<TeamInvite>).value;
    expect(requests.last.data.toString(), contains('STAFF'));
    expect(inv.smsSent, isTrue);
  });
}

final class _FakeTeam implements TeamRepository {
  _FakeTeam(this._team);
  final Team _team;
  final List<(String, TeamRole)> invites = [];

  @override
  Future<Result<Team>> team() async => Success(_team);

  @override
  Future<Result<TeamInvite>> invite(String phone, TeamRole role) async {
    invites.add((phone, role));
    return Success(TeamInvite(id: 1, phone: phone, role: role, smsSent: true));
  }

  @override
  dynamic noSuchMethod(Invocation invocation) => Future.value(const Failure<void>(UnexpectedFailure()));
}

final class _NoAuth implements AuthRepository {
  @override
  dynamic noSuchMethod(Invocation invocation) => throw UnimplementedError();
}
