import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/core/media/app_network_image.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/widgets/dealer_grid_card.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  Future<void> pumpCard(
    WidgetTester tester, {
    String companyName = 'Nərgiz Motors',
    String? tagline,
    String? description,
    bool official = false,
    String? logoUrl,
    String? coverPhotoUrl,
    String? address,
    String? city,
    int activeListingCount = 0,
    VoidCallback? onTap,
  }) async {
    // A fixed, bounded cell close to the real SliverGrid's own layout (2
    // columns, childAspectRatio: 0.5) — an overflow here means the real
    // grid would overflow too.
    await tester.pumpWidget(
      MaterialApp(
        locale: const Locale('az'),
        theme: AppTheme.light(),
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        home: Scaffold(
          body: Center(
            child: SizedBox(
              width: 178,
              height: 356,
              child: DealerGridCard(
                companyName: companyName,
                tagline: tagline,
                description: description,
                official: official,
                logoUrl: logoUrl,
                coverPhotoUrl: coverPhotoUrl,
                address: address,
                city: city,
                activeListingCount: activeListingCount,
                onTap: onTap,
              ),
            ),
          ),
        ),
      ),
    );
  }

  testWidgets('does not overflow at the grid cell size it actually renders at', (
    tester,
  ) async {
    await pumpCard(
      tester,
      tagline: 'Bakının ən böyük avtosalonu — hər zövqə uyğun',
      description:
          'Geniş çeşidli avtomobillərin satışı, lizinq və trade-in xidmətləri '
          'təklif edirik. Peşəkar komanda.',
      address: 'Heydər Əliyev prospekti, 123-cü məhəllə',
      city: 'Bakı',
      activeListingCount: 128,
    );

    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'does not overflow for an official rep with a long, wrapping name — the '
    'exact combination (2 line name + official label + description + '
    'address) that overflowed by 2.4px in the simulator',
    (tester) async {
      await pumpCard(
        tester,
        companyName: 'Otokoç Azerbaijan – İkinci əl',
        official: true,
        description:
            '"Otokoç Azərbaycan" MMC hüquqi və fiziki şəxslərə öz avtomobil '
            'parkını təqdim edir.',
        address: 'Bakı ş., Xətai r., Xocalı pr., 37 (Dəmirçi Plaza)',
        city: 'Bakı',
        activeListingCount: 3,
      );

      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'shows a neutral fallback, not a name-tinted band, when there is no cover',
    (tester) async {
      await pumpCard(tester);

      expect(find.byType(AppNetworkImage), findsNothing);
      // The company name reads as the cover-fallback text (once) plus the
      // title below it (twice total).
      expect(find.text('Nərgiz Motors'), findsNWidgets(2));
    },
  );

  testWidgets('renders the cover photo instead of the fallback when set', (
    tester,
  ) async {
    await pumpCard(tester, coverPhotoUrl: 'https://cdn.example/cover.jpg');

    expect(find.byType(AppNetworkImage), findsOneWidget);
    // Only the title now — no fallback text duplicate.
    expect(find.text('Nərgiz Motors'), findsOneWidget);
  });

  testWidgets('shows the description when provided, trimmed to 3 lines', (
    tester,
  ) async {
    await pumpCard(tester, description: 'Premium salon, geniş stok.');

    final text = tester.widget<Text>(find.text('Premium salon, geniş stok.'));
    expect(text.maxLines, 3);
  });

  testWidgets('hides the description row when it is blank', (tester) async {
    await pumpCard(tester, description: '   ');

    expect(find.text('   '), findsNothing);
  });

  testWidgets('shows the official badge and label instead of the tagline', (
    tester,
  ) async {
    await pumpCard(tester, tagline: 'Adi salon mətni', official: true);

    expect(find.byIcon(Icons.verified), findsOneWidget);
    expect(find.text('Rəsmi nümayəndə'), findsOneWidget);
    expect(find.text('Adi salon mətni'), findsNothing);
  });

  testWidgets('shows the tagline when not an official representative', (
    tester,
  ) async {
    await pumpCard(tester, tagline: 'Avtomobil lizinqi');

    expect(find.text('Avtomobil lizinqi'), findsOneWidget);
    expect(find.byIcon(Icons.verified), findsNothing);
  });

  testWidgets('joins address and city into one location line', (tester) async {
    await pumpCard(tester, address: 'Nizami küç. 10', city: 'Bakı');

    expect(find.text('Nizami küç. 10, Bakı'), findsOneWidget);
  });

  testWidgets('allows the name to wrap to 2 lines instead of truncating at 1', (
    tester,
  ) async {
    // A cover photo, so the fallback's own "Nərgiz Motors" text isn't a
    // second (ambiguous) match for the title below it.
    await pumpCard(tester, coverPhotoUrl: 'https://cdn.example/cover.jpg');

    final name = tester.widget<Text>(find.text('Nərgiz Motors'));
    expect(name.maxLines, 2);
  });

  testWidgets(
    'allows the location line to wrap to 2 lines instead of truncating at 1',
    (tester) async {
      await pumpCard(
        tester,
        address: 'Çox uzun bir ünvan sətri, ikinci sətrə keçməli olsun deyə',
        city: 'Bakı',
      );

      final location = tester.widget<Text>(
        find.textContaining('Çox uzun bir ünvan sətri'),
      );
      expect(location.maxLines, 2);
    },
  );

  testWidgets(
    'pins the footer to the bottom (a Spacer absorbs missing-content slack)',
    (tester) async {
      // No tagline/description/location — the sparsest possible card.
      await pumpCard(tester, activeListingCount: 3);

      expect(find.byType(Spacer), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'shows the active listing count compactly, with the full phrase kept '
    'for screen readers',
    (tester) async {
      await pumpCard(tester, activeListingCount: 5);

      // Bare number on-screen — full "N aktiv elan" phrase would have
      // crowded out the CTA text next to it.
      expect(find.text('5'), findsOneWidget);
      expect(find.bySemanticsLabel('5 aktiv elan'), findsOneWidget);
    },
  );

  testWidgets('labels the tap affordance with text, not just a bare chevron '
      '(2026-09-05, istifadəçi: "sağa ox işarəsinin nə olduğunu anlamır")', (
    tester,
  ) async {
    await pumpCard(tester);

    expect(find.text('Daha ətraflı'), findsOneWidget);
    expect(find.byIcon(Icons.chevron_right_rounded), findsOneWidget);
  });

  testWidgets('calls onTap when the card is tapped', (tester) async {
    var tapped = false;
    await pumpCard(tester, onTap: () => tapped = true);

    await tester.tap(find.byType(DealerGridCard));

    expect(tapped, isTrue);
  });
}
