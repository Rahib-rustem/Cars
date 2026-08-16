import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/widgets/inquiry_thread_tile.dart';

void main() {
  Future<void> pump(WidgetTester tester, InquiryThread thread) async {
    await tester.pumpWidget(
      MaterialApp(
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
}
