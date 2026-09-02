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

  testWidgets('a single photo shows no counter — nothing to count', (
    tester,
  ) async {
    await pumpGallery(tester, [photo(1)]);

    expect(find.textContaining('/'), findsNothing);
  });

  testWidgets('multiple photos show pagination dots overlaid on the '
      'image itself (a Stack, not separate content below it)', (tester) async {
    await pumpGallery(tester, [photo(1), photo(2), photo(3)]);

    expect(find.text('1 / 3'), findsNothing);
    expect(find.byType(AnimatedContainer), findsNWidgets(3));
    expect(find.byType(PageView), findsOneWidget);
  });

  testWidgets('swiping to the next photo advances the semantic position', (
    tester,
  ) async {
    await pumpGallery(tester, [photo(1), photo(2), photo(3)]);
    expect(find.text('1 / 3'), findsNothing);

    await tester.fling(find.byType(PageView), const Offset(-400, 0), 1000);
    await tester.pumpAndSettle();

    expect(find.bySemanticsLabel('2 / 3'), findsOneWidget);
  });
}
