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
/// and rules as web's OrderPriceBreakdownBlock: the delivered-to-Baku price and
/// customs, nothing more. The headline price above is already the total, so no
/// total row and no "what's included" sentence (2026-11-04, simplified, as on
/// the source). Nothing for a customs-included listing without a delivered price.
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
      OrderPriceNotIncluded(:final delivery, :final customsAzn) =>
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
                ],
        ),
    };

    if (b is OrderPriceNone) return const SizedBox.shrink();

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
        ],
      ),
    );
  }
}

class _Row extends StatelessWidget {
  const _Row({
    required this.label,
    required this.value,
    super.key,
  });

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    final style = Theme.of(context).textTheme.bodyMedium;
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
