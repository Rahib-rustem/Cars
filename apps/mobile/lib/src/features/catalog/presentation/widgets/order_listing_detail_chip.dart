import 'package:flutter/material.dart';

/// Quiet context line shown above an estimated by-order price.
class OrderListingWaitingBadge extends StatelessWidget {
  const OrderListingWaitingBadge({
    required this.label,
    required this.estimatedLabel,
    this.inclusionsTooltip,
    super.key,
  });

  final String label;
  final String estimatedLabel;
  final String? inclusionsTooltip;

  @override
  Widget build(BuildContext context) {
    final inclusions = inclusionsTooltip?.trim();

    return Semantics(
      label: '$label, $estimatedLabel',
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(
            Icons.access_time_rounded,
            size: 14,
            color: Color(0xFF94A3B8),
          ),
          const SizedBox(width: 6),
          Flexible(
            child: Text(
              '$estimatedLabel · $label',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.labelSmall?.copyWith(
                color: const Color(0xFF64748B),
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
          if (inclusions != null && inclusions.isNotEmpty)
            Tooltip(
              message: inclusions,
              triggerMode: TooltipTriggerMode.tap,
              preferBelow: false,
              child: Semantics(
                label: inclusions,
                button: true,
                child: const SizedBox(
                  width: 32,
                  height: 32,
                  child: Icon(
                    Icons.info_outline_rounded,
                    size: 14,
                    color: Color(0xFF64748B),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

/// @deprecated Use [OrderListingWaitingBadge].
typedef OrderListingInclusionsInfo = OrderListingWaitingBadge;
