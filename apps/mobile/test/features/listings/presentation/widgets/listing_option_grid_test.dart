import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_option_grid.dart';

// ListingOptionGrid's plain chip row uses a private `_OptionChip` widget
// (not Flutter's ChoiceChip, to get web's branded selected styling), which
// this test file can't import by name across a library boundary — matched
// by runtime type name instead.
Finder _optionChips() => find.byWidgetPredicate(
  (widget) => '${widget.runtimeType}' == '_OptionChip',
);

Finder _colorCards() =>
    find.byWidgetPredicate((widget) => '${widget.runtimeType}' == '_ColorCard');

void main() {
  Widget app(Widget child) => MaterialApp(
    locale: const Locale('az'),
    localizationsDelegates: AppLocalizations.localizationsDelegates,
    supportedLocales: AppLocalizations.supportedLocales,
    home: Scaffold(body: child),
  );

  // 2026-11-16: a model inside a named group is offered only as the group, so
  // typing the car's own model name («C 300», BMW «320») found nothing.
  testWidgets('typing a model inside a group finds the group and names the '
      'model under it; picking it picks the group', (tester) async {
    ListingCatalogOption? picked;
    await tester.pumpWidget(
      app(
        SizedBox(
          width: 360,
          child: ListingOptionGrid(
            label: 'Model',
            values: [
              const ListingCatalogOption(
                id: 'group-1',
                name: 'C-Class',
                memberModels: ['C 200', 'C 300 4MATIC'],
              ),
              const ListingCatalogOption(
                id: 'group-2',
                name: 'E-Class',
                memberModels: ['E 200', 'E 300'],
              ),
              for (var i = 0; i < 8; i++)
                ListingCatalogOption(id: 'm$i', name: 'Model $i'),
            ],
            selectedId: null,
            forceIconGrid: true,
            fallbackIcon: null,
            onChanged: (option) => picked = option,
          ),
        ),
      ),
    );
    expect(find.textContaining('bu qrupdadır'), findsNothing);

    await tester.enterText(find.byType(TextField), 'C 300');
    await tester.pump();
    expect(find.text('C-Class'), findsOneWidget);
    expect(find.text('C 300 4MATIC bu qrupdadır'), findsOneWidget);
    expect(find.text('E-Class'), findsNothing);
    expect(tester.takeException(), isNull);

    // the group's own name matches directly — nothing named under it
    await tester.enterText(find.byType(TextField), 'C-Cl');
    await tester.pump();
    expect(find.text('C-Class'), findsOneWidget);
    expect(find.textContaining('bu qrupdadır'), findsNothing);

    await tester.enterText(find.byType(TextField), 'C 300');
    await tester.pump();
    await tester.tap(find.text('C-Class'));
    expect(picked?.id, 'group-1');
  });

  testWidgets('text-only year grid uses compact 50px rows at phone width', (
    tester,
  ) async {
    await tester.pumpWidget(
      app(
        SizedBox(
          width: 320,
          child: ListingOptionGrid(
            label: 'İl',
            values: [
              for (var y = 2026; y >= 2015; y--)
                ListingCatalogOption(id: '$y', name: '$y'),
            ],
            selectedId: null,
            forceIconGrid: true,
            fallbackIcon: null,
            onChanged: (_) {},
          ),
        ),
      ),
    );
    final grid = tester.widget<GridView>(find.byType(GridView));
    expect(
      (grid.gridDelegate as SliverGridDelegateWithFixedCrossAxisCount)
          .mainAxisExtent,
      // 50, not 40 — the name now wraps to 2 lines instead of clipping to
      // one, so each cell needs the extra room.
      50,
    );
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'phone color grid has 40px swatches without rectangular borders',
    (tester) async {
      await tester.pumpWidget(
        app(
          SizedBox(
            width: 320,
            child: ListingOptionGrid(
              label: 'Rəng',
              values: [
                for (var i = 0; i < 12; i++)
                  ListingCatalogOption(
                    id: '$i',
                    name: 'Rəng $i',
                    hex: '#ffffff',
                  ),
              ],
              selectedId: null,
              onChanged: (_) {},
            ),
          ),
        ),
      );
      final circles = find.byWidgetPredicate(
        (w) =>
            w is Container &&
            w.decoration is BoxDecoration &&
            (w.decoration as BoxDecoration).shape == BoxShape.circle,
      );
      expect(circles, findsNWidgets(12));
      for (final element in circles.evaluate()) {
        expect(
          tester.getSize(find.byWidget(element.widget)),
          const Size(40, 40),
        );
      }
      final rectangles = find.descendant(
        of: _colorCards(),
        matching: find.byWidgetPredicate(
          (w) =>
              w is Container &&
              w.decoration is BoxDecoration &&
              (w.decoration as BoxDecoration).shape == BoxShape.rectangle &&
              (w.decoration as BoxDecoration).border != null,
        ),
      );
      expect(rectangles, findsNothing);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'a short list collapses to a summary pill after a pick, same as a '
    'long one — even a 2-option field doesn\'t need to keep claiming a '
    'whole row once it\'s answered',
    (tester) async {
      ListingCatalogOption? selected;
      String? selectedId;
      await tester.pumpWidget(
        app(
          StatefulBuilder(
            builder: (context, setState) => ListingOptionGrid(
              label: 'Marka',
              values: const [
                ListingCatalogOption(id: 'bmw', name: 'BMW'),
                ListingCatalogOption(id: 'audi', name: 'Audi'),
              ],
              selectedId: selectedId,
              onChanged: (value) => setState(() {
                selected = value;
                selectedId = value.id;
              }),
            ),
          ),
        ),
      );

      expect(_optionChips(), findsNWidgets(2));
      expect(find.text('Axtarın'), findsNothing);

      await tester.tap(find.text('Audi'));
      await tester.pumpAndSettle();

      expect(selected?.id, 'audi');
      expect(
        _optionChips(),
        findsNothing,
        reason: 'picked — collapsed into the summary pill, chips are gone',
      );
      expect(find.text('Audi'), findsOneWidget);
    },
  );

  testWidgets('a long list shows a search box and filters chips as you type', (
    tester,
  ) async {
    final values = [
      for (var i = 0; i < ListingOptionGrid.searchThreshold + 1; i++)
        ListingCatalogOption(id: '$i', name: 'Make $i'),
    ];
    ListingCatalogOption? selected;
    await tester.pumpWidget(
      app(
        ListingOptionGrid(
          label: 'Marka',
          values: values,
          selectedId: null,
          onChanged: (value) => selected = value,
          onClear: () {},
        ),
      ),
    );

    expect(find.byType(TextField), findsOneWidget);
    expect(_optionChips(), findsNWidgets(values.length));

    await tester.enterText(find.byType(TextField), 'Make 3');
    await tester.pumpAndSettle();

    expect(_optionChips(), findsOneWidget);
    await tester.tap(find.text('Make 3').last);
    await tester.pumpAndSettle();

    expect(selected?.id, '3');
  });

  testWidgets(
    'tapping the collapsed summary clears the field and the grid reappears',
    (tester) async {
      await tester.pumpWidget(app(const _StatefulGrid()));

      expect(_optionChips(), findsNWidgets(9));

      await tester.tap(find.text('Make 3'));
      await tester.pumpAndSettle();

      expect(_optionChips(), findsNothing);
      expect(find.text('Make 3'), findsOneWidget);
      expect(find.text('Marka'), findsOneWidget);

      // Tapping the summary clears the selection; the grid reopens with
      // nothing highlighted, ready for a fresh pick.
      await tester.tap(find.text('Make 3'));
      await tester.pumpAndSettle();

      expect(_optionChips(), findsNWidgets(9));
      final state = tester.state<_StatefulGridState>(
        find.byType(_StatefulGrid),
      );
      expect(state.selectedId, isNull);
    },
  );

  testWidgets(
    'a long list already answered when it first appears starts collapsed',
    (tester) async {
      final values = [
        for (var i = 0; i < ListingOptionGrid.searchThreshold + 1; i++)
          ListingCatalogOption(id: '$i', name: 'Make $i'),
      ];
      await tester.pumpWidget(
        app(
          ListingOptionGrid(
            label: 'Marka',
            values: values,
            selectedId: '3',
            onChanged: (_) {},
            onClear: () {},
          ),
        ),
      );

      expect(_optionChips(), findsNothing);
      expect(find.text('Make 3'), findsOneWidget);
    },
  );

  testWidgets('options with a logo render as a card grid instead of chips', (
    tester,
  ) async {
    ListingCatalogOption? selected;
    await tester.pumpWidget(
      app(
        ListingOptionGrid(
          label: 'Marka',
          values: const [
            ListingCatalogOption(
              id: 'bmw',
              name: 'BMW',
              logoUrl: 'https://example.com/bmw.png',
            ),
            ListingCatalogOption(
              id: 'audi',
              name: 'Audi',
              logoUrl: 'https://example.com/audi.png',
            ),
          ],
          selectedId: null,
          onChanged: (value) => selected = value,
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(_optionChips(), findsNothing);
    expect(find.text('BMW'), findsOneWidget);
    expect(find.text('Audi'), findsOneWidget);
    expect(
      find.byType(GridView),
      findsNothing,
      reason:
          'a short icon list (e.g. body types) sizes to its own '
          'content instead of stretching into a 4-column grid',
    );

    await tester.tap(find.text('Audi'));
    await tester.pumpAndSettle();

    expect(selected?.id, 'audi');
  });

  testWidgets('forceIconGrid renders the same icon+name card grid even when no '
      'option carries a real logo/icon (model, year) — a generic fallback '
      'glyph fills the icon slot instead of falling back to plain chips', (
    tester,
  ) async {
    ListingCatalogOption? selected;
    await tester.pumpWidget(
      app(
        ListingOptionGrid(
          label: 'İl',
          values: const [
            ListingCatalogOption(id: '2024', name: '2024'),
            ListingCatalogOption(id: '2023', name: '2023'),
          ],
          selectedId: null,
          onChanged: (value) => selected = value,
          forceIconGrid: true,
          fallbackIcon: Icons.calendar_today_outlined,
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(_optionChips(), findsNothing);
    expect(find.text('2024'), findsOneWidget);
    expect(find.text('2023'), findsOneWidget);
    expect(find.byIcon(Icons.calendar_today_outlined), findsNWidgets(2));

    await tester.tap(find.text('2023'));
    await tester.pumpAndSettle();

    expect(selected?.id, '2023');
  });

  testWidgets(
    'forceIconGrid defaults to the generic car glyph when no fallbackIcon '
    'is given',
    (tester) async {
      await tester.pumpWidget(
        app(
          ListingOptionGrid(
            label: 'Model',
            values: const [
              ListingCatalogOption(id: 'x5', name: 'X5'),
              ListingCatalogOption(id: 'x6', name: 'X6'),
            ],
            selectedId: null,
            onChanged: (_) {},
            forceIconGrid: true,
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.byIcon(Icons.directions_car_outlined), findsNWidgets(2));
    },
  );

  testWidgets(
    'a long icon list (e.g. makes) stretches into a 4-column grid and '
    'still reports search text upstream',
    (tester) async {
      final values = [
        for (var i = 0; i < ListingOptionGrid.searchThreshold + 1; i++)
          ListingCatalogOption(
            id: '$i',
            name: 'Make $i',
            logoUrl: 'https://example.com/$i.png',
          ),
      ];
      String? searched;
      await tester.pumpWidget(
        app(
          ListingOptionGrid(
            label: 'Marka',
            values: values,
            selectedId: null,
            onChanged: (_) {},
            onClear: () {},
            onSearchChanged: (value) => searched = value,
          ),
        ),
      );
      await tester.pumpAndSettle();

      final gridView = tester.widget<GridView>(find.byType(GridView));
      final delegate =
          gridView.gridDelegate as SliverGridDelegateWithFixedCrossAxisCount;
      expect(
        delegate.crossAxisCount,
        4,
        reason:
            'fills the row edge to edge in 4 even columns instead of '
            'leaving a gap on the right the way a fixed tile width does',
      );

      await tester.enterText(find.byType(TextField), 'Make 3');
      await tester.pump();

      expect(searched, 'Make 3');
    },
  );

  testWidgets(
    'two short, already-answered fields sit on the same row instead of '
    'each claiming a full row to itself',
    (tester) async {
      // Regression test: the collapse transition used to wrap every
      // collapsed pill in a SizeTransition, which — regardless of the
      // pill's own small size — always fills the entire width offered
      // to it on its un-animated (cross) axis. Inside the parent's Wrap
      // that meant every single answered field claimed a full row no
      // matter how short its content was, stacking fields that should
      // have packed side by side into one field per line instead.
      await tester.pumpWidget(
        app(
          Wrap(
            spacing: 12,
            runSpacing: 12,
            children: [
              ListingOptionGrid(
                label: 'Yanacaq növü',
                values: const [
                  ListingCatalogOption(id: 'petrol', name: 'Benzin'),
                ],
                selectedId: 'petrol',
                onChanged: (_) {},
                onClear: () {},
              ),
              ListingOptionGrid(
                label: 'Ötürücü',
                values: const [ListingCatalogOption(id: 'rwd', name: 'Arxa')],
                selectedId: 'rwd',
                onChanged: (_) {},
                onClear: () {},
              ),
            ],
          ),
        ),
      );
      await tester.pumpAndSettle();

      final firstTop = tester.getTopLeft(find.text('Benzin')).dy;
      final secondTop = tester.getTopLeft(find.text('Arxa')).dy;
      expect(
        firstTop,
        secondTop,
        reason: 'both pills should be on the same row, not stacked',
      );
    },
  );

  testWidgets(
    'a collapsed pill in a stretch-aligned Column (color, market — any '
    'field not sharing a row with siblings) hugs the left edge instead of '
    'floating in the middle',
    (tester) async {
      // Regression test: AnimatedSwitcher's default layoutBuilder centers
      // its child within whatever width it's given. Inside a Wrap that's
      // harmless (the whole thing is only ever as wide as its content),
      // but a lone field in a CrossAxisAlignment.stretch Column (the
      // appearance/color and market sections both look like this — a
      // single ListingOptionGrid, no surrounding Wrap) gets stretched to
      // the full row, and the pill then visibly floated dead center of
      // it instead of sitting flush left like every other answered field.
      await tester.pumpWidget(
        app(
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              ListingOptionGrid(
                label: 'Bazar',
                values: const [
                  ListingCatalogOption(id: 'local', name: 'Yerli'),
                ],
                selectedId: 'local',
                onChanged: (_) {},
                onClear: () {},
              ),
            ],
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(
        tester.getTopLeft(find.text('Yerli')).dx,
        lessThan(40),
        reason: 'should hug the left edge, not float in the middle',
      );
    },
  );

  testWidgets('a color option renders its swatch on the chip', (tester) async {
    await tester.pumpWidget(
      app(
        ListingOptionGrid(
          label: 'Rəng',
          values: const [
            ListingCatalogOption(id: 'black', name: 'Qara', hex: '#1A1A1A'),
          ],
          selectedId: null,
          onChanged: (_) {},
        ),
      ),
    );

    expect(_colorCards(), findsOneWidget);
    expect(find.text('Qara'), findsOneWidget);
    final swatchFinder = find.descendant(
      of: _colorCards(),
      matching: find.byWidgetPredicate(
        (widget) =>
            widget is Container &&
            widget.decoration is BoxDecoration &&
            (widget.decoration! as BoxDecoration).shape == BoxShape.circle,
      ),
    );
    expect(swatchFinder, findsOneWidget);
    final decoration =
        tester.widget<Container>(swatchFinder).decoration! as BoxDecoration;
    expect(decoration.color, const Color(0xFF1A1A1A));
  });

  test('parseSwatchHex handles missing "#" and falls back on bad input', () {
    expect(parseSwatchHex('#1A1A1A'), const Color(0xFF1A1A1A));
    expect(parseSwatchHex('1A1A1A'), const Color(0xFF1A1A1A));
    expect(parseSwatchHex('not-a-color'), const Color(0xFF9CA3AF));
  });

  testWidgets('disabled grid does not report taps', (tester) async {
    var tapped = false;
    await tester.pumpWidget(
      app(
        ListingOptionGrid(
          label: 'Marka',
          values: const [ListingCatalogOption(id: 'bmw', name: 'BMW')],
          selectedId: null,
          enabled: false,
          onChanged: (_) => tapped = true,
        ),
      ),
    );

    await tester.tap(find.text('BMW'));
    await tester.pumpAndSettle();

    expect(tapped, isFalse);
  });
}

/// Stands in for a real parent (like a ListingFormController-backed
/// section) that feeds the newly selected id — or null, once cleared —
/// back into selectedId.
class _StatefulGrid extends StatefulWidget {
  const _StatefulGrid();

  @override
  State<_StatefulGrid> createState() => _StatefulGridState();
}

class _StatefulGridState extends State<_StatefulGrid> {
  String? selectedId;

  static final _values = [
    for (var i = 0; i < ListingOptionGrid.searchThreshold + 1; i++)
      ListingCatalogOption(id: '$i', name: 'Make $i'),
  ];

  @override
  Widget build(BuildContext context) {
    return ListingOptionGrid(
      label: 'Marka',
      values: _values,
      selectedId: selectedId,
      onChanged: (value) => setState(() => selectedId = value.id),
      onClear: () => setState(() => selectedId = null),
    );
  }
}
