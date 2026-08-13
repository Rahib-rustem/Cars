import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/features/profile/domain/account_profile.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/widgets/profile_form.dart';

void main() {
  testWidgets('profile form renders at 320px and submits validated values', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(320, 700);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    AccountProfileDraft? submitted;

    await tester.pumpWidget(
      _app(
        ProfileForm(
          profile: _profile,
          saving: false,
          onSave: (value) => submitted = value,
        ),
      ),
    );

    expect(find.text('Mobil nömrə'), findsOneWidget);
    expect(tester.takeException(), isNull);
    await tester.enterText(find.byType(TextFormField).at(2), 'wrong');
    await tester.tap(find.text('Dəyişiklikləri yadda saxla'));
    await tester.pump();
    expect(find.text('Düzgün e-poçt ünvanı daxil edin.'), findsOneWidget);
    expect(submitted, isNull);

    await tester.enterText(
      find.byType(TextFormField).at(2),
      'aylin@example.com',
    );
    await tester.tap(find.text('Dəyişiklikləri yadda saxla'));
    await tester.pump();
    expect(submitted?.email, 'aylin@example.com');
  });
}

const _profile = AccountProfile(
  id: 7,
  phone: '+994501112233',
  role: 'BUYER',
  firstName: 'Aylin',
  lastName: 'Əliyeva',
  activeListings: 1,
  pendingListings: 0,
  totalListings: 1,
  canDeleteAccount: true,
);

Widget _app(Widget child) => MaterialApp(
  locale: const Locale('az'),
  theme: AppTheme.light(),
  localizationsDelegates: AppLocalizations.localizationsDelegates,
  supportedLocales: AppLocalizations.supportedLocales,
  home: Scaffold(
    body: SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: child,
      ),
    ),
  ),
);
