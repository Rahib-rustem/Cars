import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/widgets/dealer_info_card.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  Future<void> pumpCard(
    WidgetTester tester, {
    String? tagline,
    String? description,
    bool official = false,
  }) async {
    await tester.pumpWidget(
      MaterialApp(
        locale: const Locale('az'),
        theme: AppTheme.light(),
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        home: Scaffold(
          body: DealerInfoCard(
            companyName: 'Nərgiz Motors',
            tagline: tagline,
            description: description,
            official: official,
          ),
        ),
      ),
    );
  }

  testWidgets(
    'shows verified icon and official distributor text when official',
    (tester) async {
      await pumpCard(
        tester,
        tagline: 'Avtomobillərdən daha çoxu.',
        official: true,
      );

      expect(find.byIcon(Icons.verified), findsOneWidget);
      expect(find.text('Rəsmi nümayəndə'), findsOneWidget);
      expect(find.text('Avtomobillərdən daha çoxu.'), findsNothing);
    },
  );

  testWidgets('keeps official distributor text when tagline is blank', (
    tester,
  ) async {
    await pumpCard(tester, official: true);

    expect(find.byIcon(Icons.verified), findsOneWidget);
    expect(find.text('Rəsmi nümayəndə'), findsOneWidget);
    expect(find.text('Avtomobillərdən daha çoxu.'), findsNothing);
  });

  testWidgets('shows an optional activity line for a regular salon', (
    tester,
  ) async {
    await pumpCard(tester, tagline: 'Avtomobil lizinqi');

    expect(find.text('Nərgiz Motors'), findsOneWidget);
    expect(find.text('Avtomobil lizinqi'), findsOneWidget);
    expect(find.byIcon(Icons.verified), findsNothing);
    expect(find.text('Rəsmi nümayəndə'), findsNothing);
  });

  testWidgets('hides the line when it is blank', (tester) async {
    await pumpCard(tester, tagline: '   ');

    expect(find.text('Nərgiz Motors'), findsOneWidget);
    expect(find.text('Avtomobil lizinqi'), findsNothing);
  });

  testWidgets('shows the shared car-glyph fallback when there is no logo', (
    tester,
  ) async {
    await pumpCard(tester);

    expect(find.byIcon(Icons.directions_car_rounded), findsOneWidget);
  });

  testWidgets('shows description when provided', (tester) async {
    await pumpCard(
      tester,
      tagline: 'Avtomobil lizinqi',
      description: 'Geniş çeşidli avtomobillərin satışı və lizinqi.',
    );

    expect(find.text('Nərgiz Motors'), findsOneWidget);
    expect(find.text('Avtomobil lizinqi'), findsOneWidget);
    expect(
      find.text('Geniş çeşidli avtomobillərin satışı və lizinqi.'),
      findsOneWidget,
    );
  });
}
