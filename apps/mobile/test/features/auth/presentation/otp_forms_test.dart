import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/otp/widgets/otp_code_form.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/otp/widgets/otp_phone_form.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets(
    'the phone field accepts a number without a leading "+" and rejects '
    'one with too few digits',
    (tester) async {
      String? submitted;
      await tester.pumpWidget(
        _app(
          OtpPhoneForm(
            loading: false,
            onSubmit: (value) => submitted = value,
          ),
        ),
      );

      await tester.enterText(find.byType(TextFormField), '994501234567');
      await tester.tap(find.text('Kodu göndər'));
      await tester.pump();

      expect(submitted, '994501234567');
      expect(find.text('Düzgün mobil nömrə daxil edin.'), findsNothing);

      await tester.enterText(find.byType(TextFormField), '12345');
      await tester.tap(find.text('Kodu göndər'));
      await tester.pump();

      expect(find.text('Düzgün mobil nömrə daxil edin.'), findsOneWidget);
    },
  );

  testWidgets('phone and code forms render at 320px without overflow', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(320, 700);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(
      _app(OtpPhoneForm(loading: false, onSubmit: (_) {})),
    );
    expect(find.text('Mobil nömrə'), findsOneWidget);
    expect(tester.takeException(), isNull);

    await tester.pumpWidget(
      _app(
        OtpCodeForm(
          phone: '+994501234567',
          loading: false,
          onSubmit: (_) {},
          onEditPhone: () {},
          onResend: () {},
        ),
      ),
    );
    expect(find.text('6 rəqəmli kod'), findsOneWidget);
    expect(tester.takeException(), isNull);

    await tester.pumpWidget(
      _app(
        OtpCodeForm(
          phone: '+994501234567',
          loading: false,
          onSubmit: (_) {},
          onEditPhone: () {},
          onResend: () {},
          devCode: '654321',
        ),
      ),
    );
    expect(find.text('DEV OTP: 654321'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('does not show a dev OTP banner when devCode is null', (
    tester,
  ) async {
    await tester.pumpWidget(
      _app(
        OtpCodeForm(
          phone: '+994501234567',
          loading: false,
          onSubmit: (_) {},
          onEditPhone: () {},
          onResend: () {},
        ),
      ),
    );

    expect(find.textContaining('DEV OTP'), findsNothing);
  });

  testWidgets(
    'shows the dev OTP banner and fills the code field on tap when set',
    (tester) async {
      await tester.pumpWidget(
        _app(
          OtpCodeForm(
            phone: '+994501234567',
            loading: false,
            onSubmit: (_) {},
            onEditPhone: () {},
            onResend: () {},
            devCode: '654321',
          ),
        ),
      );

      expect(find.text('DEV OTP: 654321'), findsOneWidget);
      expect(find.text('654321'), findsNothing);

      await tester.tap(find.text('Doldur'));
      await tester.pump();

      expect(find.text('654321'), findsOneWidget);
    },
  );
}

Widget _app(Widget child) => MaterialApp(
  locale: const Locale('az'),
  theme: AppTheme.light(),
  localizationsDelegates: AppLocalizations.localizationsDelegates,
  supportedLocales: AppLocalizations.supportedLocales,
  home: Scaffold(
    body: SafeArea(
      child: Padding(padding: const EdgeInsets.all(16), child: child),
    ),
  ),
);
