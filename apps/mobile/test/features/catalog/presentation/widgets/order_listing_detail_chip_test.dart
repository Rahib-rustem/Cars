import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/order_listing_detail_chip.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('shows explicit by-order estimated-price status', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: OrderListingWaitingBadge(
            label: 'Sifarişlə',
            estimatedLabel: 'Təxmini qiymət',
          ),
        ),
      ),
    );

    expect(find.text('Təxmini qiymət · Sifarişlə'), findsOneWidget);
    expect(find.byIcon(Icons.access_time_rounded), findsOneWidget);
    final icon = tester.widget<Icon>(find.byIcon(Icons.access_time_rounded));
    expect(icon.size, 14);
  });

  testWidgets('shows info badge when inclusions tooltip is set', (
    tester,
  ) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: OrderListingWaitingBadge(
            label: 'Sifarişlə',
            estimatedLabel: 'Təxmini qiymət',
            inclusionsTooltip:
                'Qiymətə nəqliyyat xərcləri və gömrük rüsumları daxildir',
          ),
        ),
      ),
    );

    expect(find.byIcon(Icons.info_outline_rounded), findsOneWidget);
  });
}
