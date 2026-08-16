import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/widgets/inquiry_thread_tile.dart';

void main() {
  Future<void> pump(WidgetTester tester, InquiryThread thread) async {
    await tester.pumpWidget(
      MaterialApp(
        locale: const Locale('az'),
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        home: Scaffold(
          body: InquiryThreadTile(thread: thread, onTap: () {}),
        ),
      ),
    );
  }

  testWidgets(
    'shows the contact name as the title (not the car title) and their '
    'initial as the avatar — a car photo there previously read as "the '
    'car is messaging you"',
    (tester) async {
      const thread = InquiryThread(
        id: 1,
        role: InquiryRole.seller,
        messages: [],
        read: false,
        canSend: true,
        awaitingYourReply: true,
        contactName: 'Elvin',
        listingTitle: 'Toyota Camry 2026',
        preview: 'Salam, hələ satılırmı?',
      );

      await pump(tester, thread);

      expect(find.text('Elvin'), findsOneWidget);
      expect(find.text('E'), findsOneWidget);
      expect(find.text('Toyota Camry 2026'), findsOneWidget);
      expect(find.text('Salam, hələ satılırmı?'), findsOneWidget);
    },
  );

  testWidgets(
    'falls back to the listing title when the contact name is blank',
    (tester) async {
      const thread = InquiryThread(
        id: 1,
        role: InquiryRole.buyer,
        messages: [],
        read: true,
        canSend: true,
        awaitingYourReply: false,
        listingTitle: 'BMW 535 2011',
        preview: 'Təşəkkürlər.',
      );

      await pump(tester, thread);

      expect(find.text('BMW 535 2011'), findsNWidgets(2));
    },
  );

  testWidgets(
    'trailing shows the last-message date and, only while unread, a small '
    'dot underneath it — matching dashboard\'s recent-inquiries row',
    (tester) async {
      final unread = InquiryThread(
        id: 1,
        role: InquiryRole.seller,
        messages: const [],
        read: false,
        canSend: true,
        awaitingYourReply: true,
        contactName: 'Elvin',
        listingTitle: 'Toyota Camry 2026',
        preview: 'Salam',
        lastMessageAt: DateTime(2026, 8, 16, 14, 30),
      );

      await pump(tester, unread);

      expect(find.byIcon(Icons.circle), findsOneWidget);
      expect(find.textContaining('16'), findsOneWidget);
    },
  );

  testWidgets(
    'the dot disappears once the thread is read, date stays',
    (tester) async {
      final read = InquiryThread(
        id: 1,
        role: InquiryRole.seller,
        messages: const [],
        read: true,
        canSend: true,
        awaitingYourReply: false,
        contactName: 'Elvin',
        listingTitle: 'Toyota Camry 2026',
        preview: 'Salam',
        lastMessageAt: DateTime(2026, 8, 16, 14, 30),
      );

      await pump(tester, read);

      expect(find.byIcon(Icons.circle), findsNothing);
      expect(find.textContaining('16'), findsOneWidget);
    },
  );
}
