import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/app/widgets/multi_select_dropdown_field.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  Future<void> pump(
    WidgetTester tester, {
    List<String> options = const ['BMW', 'Audi', 'Toyota'],
    List<String> selected = const [],
    bool loading = false,
    bool enabled = true,
    ValueChanged<List<String>>? onChanged,
  }) => tester.pumpWidget(
    MaterialApp(
      locale: const Locale('az'),
      theme: AppTheme.light(),
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      supportedLocales: AppLocalizations.supportedLocales,
      home: Scaffold(
        body: MultiSelectDropdownField(
          label: 'Markalar',
          options: options,
          selected: selected,
          loading: loading,
          enabled: enabled,
          onChanged: onChanged ?? (_) {},
        ),
      ),
    ),
  );

  testWidgets('shows the placeholder when nothing is selected', (tester) async {
    await pump(tester);

    expect(find.text('Seçin'), findsOneWidget);
  });

  testWidgets('shows a "N selected" summary instead of listing the values', (
    tester,
  ) async {
    await pump(tester, selected: ['BMW', 'Audi']);

    expect(find.text('2 seçildi'), findsOneWidget);
  });

  testWidgets('shows a spinner and ignores taps while loading', (tester) async {
    var opened = false;
    await pump(tester, loading: true, onChanged: (_) => opened = true);

    expect(find.byType(CircularProgressIndicator), findsOneWidget);

    // Not pumpAndSettle — a CircularProgressIndicator animates forever, so
    // settling would time out; a single pump is enough to see the tap was
    // ignored.
    await tester.tap(find.text('Seçin'));
    await tester.pump();

    expect(opened, isFalse);
    expect(find.text('BMW'), findsNothing);
  });

  testWidgets('opens a checklist sheet on tap, listing every option', (
    tester,
  ) async {
    await pump(tester);

    await tester.tap(find.text('Seçin'));
    await tester.pumpAndSettle();

    expect(find.text('BMW'), findsOneWidget);
    expect(find.text('Audi'), findsOneWidget);
    expect(find.text('Toyota'), findsOneWidget);
  });

  testWidgets('pre-checks the already-selected options in the sheet', (
    tester,
  ) async {
    await pump(tester, selected: ['Audi']);

    await tester.tap(find.text('1 seçildi'));
    await tester.pumpAndSettle();

    final tile = tester.widget<CheckboxListTile>(
      find.widgetWithText(CheckboxListTile, 'Audi'),
    );
    expect(tile.value, isTrue);
  });

  testWidgets(
    'reports the whole new selection on confirm, not a per-tap toggle',
    (tester) async {
      List<String>? result;
      await pump(tester, onChanged: (value) => result = value);

      await tester.tap(find.text('Seçin'));
      await tester.pumpAndSettle();
      await tester.tap(find.widgetWithText(CheckboxListTile, 'BMW'));
      await tester.pump();
      await tester.tap(find.widgetWithText(CheckboxListTile, 'Toyota'));
      await tester.pump();
      await tester.tap(find.text('Təsdiqlə (2)'));
      await tester.pumpAndSettle();

      expect(result, ['BMW', 'Toyota']);
    },
  );

  testWidgets(
    'does not report anything when the sheet is dismissed unconfirmed',
    (tester) async {
      var called = false;
      await pump(tester, onChanged: (_) => called = true);

      await tester.tap(find.text('Seçin'));
      await tester.pumpAndSettle();
      await tester.tap(find.widgetWithText(CheckboxListTile, 'BMW'));
      // Dismiss by tapping the scrim instead of confirming.
      await tester.tapAt(const Offset(20, 20));
      await tester.pumpAndSettle();

      expect(called, isFalse);
    },
  );
}
