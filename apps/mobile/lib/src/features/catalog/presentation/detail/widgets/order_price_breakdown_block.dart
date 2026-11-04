import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/order_price_breakdown.dart';

/// "28 200 ₼" — space-grouped whole manat, as the source writes these figures
/// (and web's block: formatGroupedDigits).
String _grouped(num value) => value
    .round()
    .toString()
    .replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => ' ');

String _symbol(String currency) => switch (currency) {
  'USD' => r'$',
  'EUR' => '€',
  _ => '₼',
};

/// "Qiymət nədən ibarətdir" under a by-order listing's price — same content
/// and rules as web's OrderPriceBreakdownBlock (2026-11-03): delivered-to-Baku
/// price and customs, plus the estimated total when customs is not in the
/// price. A customs-included listing without a delivered price shows only the
/// one-line note.
class OrderPriceBreakdownBlock extends StatelessWidget {
  const OrderPriceBreakdownBlock({required this.detail, super.key});

  final CatalogDetail detail;

  @override
  Widget build(BuildContext context) {
    if (!detail.availableByOrder) return const SizedBox.shrink();
    final l10n = context.l10n;
    final theme = Theme.of(context);
    final b = OrderPriceBreakdown.of(
      availableByOrder: detail.availableByOrder,
      price: detail.price,
      currency: detail.currency,
      customsIncluded: detail.customsIncluded,
      bakuDeliveryPrice: detail.bakuDeliveryPrice,
      bakuDeliveryCurrency: detail.bakuDeliveryCurrency,
      customsDutyEstimate: detail.customsDutyEstimate,
    );
    final note = Text(
      detail.customsIncluded == true
          ? l10n.orderPriceNoteIncluded
          : l10n.orderPriceNoteNotIncluded,
      key: const Key('orderPriceNote'),
      style: theme.textTheme.bodySmall?.copyWith(
        color: theme.colorScheme.onSurfaceVariant,
      ),
    );

    final (OrderPriceAmount delivery, List<Widget> rows) = switch (b) {
      OrderPriceNone() => (const OrderPriceAmount(0, 'AZN', 0), const []),
      OrderPriceIncluded(:final delivery, :final customsAzn) => (
        delivery,
        [
          _Row(
            key: const Key('orderPriceCustoms'),
            label: l10n.orderPriceCustoms,
            value: '≈ ${_grouped(customsAzn)} ₼',
          ),
        ],
      ),
      OrderPriceNotIncluded(:final delivery, :final customsAzn, :final totalAzn) =>
        (
          delivery,
          customsAzn == null
              ? [
                  Text(
                    l10n.orderPriceCustomsPending,
                    key: const Key('orderPriceCustomsPending'),
                    style: theme.textTheme.bodySmall?.copyWith(
                      color: theme.colorScheme.onSurfaceVariant,
                    ),
                  ),
                ]
              : [
                  _Row(
                    key: const Key('orderPriceCustoms'),
                    label: l10n.orderPriceCustomsEstimated,
                    value: '≈ ${_grouped(customsAzn)} ₼',
                  ),
                  const Divider(height: AppSpacing.sm),
                  _Row(
                    key: const Key('orderPriceTotal'),
                    label: l10n.orderPriceTotal,
                    value: '≈ ${_grouped(totalAzn!)} ₼',
                    strong: true,
                  ),
                ],
        ),
    };

    if (b is OrderPriceNone) return note;

    final deliveryValue = delivery.currency == 'AZN'
        ? '${_grouped(delivery.azn)} ₼'
        : '${_grouped(delivery.amount)} ${_symbol(delivery.currency)}\n'
              '≈ ${_grouped(delivery.azn)} ₼';

    return Container(
      key: const Key('orderPriceBreakdown'),
      width: double.infinity,
      padding: const EdgeInsets.all(AppSpacing.sm),
      decoration: BoxDecoration(
        color: const Color(0xFFFFFBEB),
        border: Border.all(color: const Color(0xFFFCD34D)),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            l10n.orderPriceTitle,
            style: theme.textTheme.titleSmall?.copyWith(
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: AppSpacing.xs),
          _Row(
            key: const Key('orderPriceDelivery'),
            label: l10n.orderPriceDelivery,
            value: deliveryValue,
          ),
          const SizedBox(height: AppSpacing.xxs),
          ...rows,
          const SizedBox(height: AppSpacing.xs),
          note,
        ],
      ),
    );
  }
}

class _Row extends StatelessWidget {
  const _Row({
    required this.label,
    required this.value,
    this.strong = false,
    super.key,
  });

  final String label;
  final String value;
  final bool strong;

  @override
  Widget build(BuildContext context) {
    final style = Theme.of(context).textTheme.bodyMedium?.copyWith(
      fontWeight: strong ? FontWeight.w700 : FontWeight.w400,
    );
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(child: Text(label, style: style)),
          const SizedBox(width: AppSpacing.sm),
          Text(value, textAlign: TextAlign.end, style: style),
        ],
      ),
    );
  }
}
