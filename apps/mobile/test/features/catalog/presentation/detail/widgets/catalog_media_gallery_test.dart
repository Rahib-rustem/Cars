import 'package:avtoline_mobile/src/features/catalog/domain/catalog_media.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/widgets/catalog_media_gallery.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  CatalogMedia photo(int id) => CatalogMedia(
    id: id,
    url: 'https://cdn.example/$id.webp',
    type: CatalogMediaType.image,
    isPrimary: id == 1,
    displayOrder: id,
  );

  Future<void> pumpGallery(WidgetTester tester, List<CatalogMedia> media) =>
      tester.pumpWidget(
        MaterialApp(
          home: Scaffold(body: CatalogMediaGallery(media: media)),
        ),
      );

  testWidgets(
    'a single photo shows no counter — nothing to count',
    (tester) async {
      await pumpGallery(tester, [photo(1)]);

      expect(find.textContaining('/'), findsNothing);
    },
  );

  testWidgets(
    'multiple photos show a "current / total" counter overlaid on the '
    'image itself (a Stack, not separate content below it)',
    (tester) async {
      await pumpGallery(tester, [photo(1), photo(2), photo(3)]);

      expect(find.text('1 / 3'), findsOneWidget);
      // The counter must be a descendant of the same Stack painting the
      // photo, i.e. an overlay — not a sibling rendered underneath it.
      expect(
        find.ancestor(of: find.text('1 / 3'), matching: find.byType(Stack)),
        findsOneWidget,
      );
    },
  );

  testWidgets('swiping to the next photo advances the counter', (
    tester,
  ) async {
    await pumpGallery(tester, [photo(1), photo(2), photo(3)]);
    expect(find.text('1 / 3'), findsOneWidget);

    await tester.fling(find.byType(PageView), const Offset(-400, 0), 1000);
    await tester.pumpAndSettle();

    expect(find.text('2 / 3'), findsOneWidget);
  });
}
