import { ClockIcon, InfoIcon } from '../icons';
import { cn } from '../../cn';

export interface OrderListingWaitingBadgeProps {
  label?: string;
  estimatedLabel?: string;
  /** Customs + transport — info tap/hover. */
  inclusionsTooltip?: string | null;
  className?: string;
}

/** Quiet context line shown above an estimated by-order price. */
export function OrderListingWaitingBadge({
  label = 'Sifarişlə',
  estimatedLabel = 'Təxmini qiymət',
  inclusionsTooltip,
  className,
}: OrderListingWaitingBadgeProps) {
  const inclusions = inclusionsTooltip?.trim();
  return (
    <span
      className={cn(
        'relative inline-flex min-w-0 items-center gap-1.5 text-xs font-medium text-slate-500',
        className,
      )}
    >
      <ClockIcon size={14} strokeWidth={2} className="shrink-0 text-slate-400" aria-hidden />
      <span className="truncate">{estimatedLabel}</span>
      <span className="text-slate-300" aria-hidden>·</span>
      <span className="truncate font-semibold text-slate-600">{label}</span>
      {inclusions ? (
        <span
          tabIndex={0}
          role="note"
          aria-label={inclusions}
          className={cn(
            'group/order-info relative inline-flex cursor-help',
            'h-6 w-6 items-center justify-center rounded-full text-slate-400',
            'transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-hidden',
          )}
        >
          <InfoIcon size={12} className="shrink-0" aria-hidden />
          <span
            role="tooltip"
            className={cn(
              'pointer-events-none absolute bottom-full right-0 z-50 mb-2 w-max max-w-xs',
              'rounded-lg bg-slate-900 px-2.5 py-1.5',
              'text-left text-xs font-medium leading-snug text-white shadow-lg',
              'opacity-0 transition-opacity duration-150',
              'group-hover/order-info:opacity-100 group-focus-within/order-info:opacity-100',
              'after:absolute after:top-full after:right-2 after:border-4',
              'after:border-transparent after:border-t-slate-900',
            )}
          >
            {inclusions}
          </span>
        </span>
      ) : null}
    </span>
  );
}

/** @deprecated Use OrderListingWaitingBadge */
export type OrderListingInclusionsInfoProps = OrderListingWaitingBadgeProps & {
  tooltip?: string;
};

/** @deprecated Use OrderListingWaitingBadge */
export function OrderListingInclusionsInfo({
  tooltip,
  inclusionsTooltip,
  className,
}: OrderListingInclusionsInfoProps) {
  return (
    <OrderListingWaitingBadge
      inclusionsTooltip={inclusionsTooltip ?? tooltip}
      className={className}
    />
  );
}

/** @deprecated Use OrderListingWaitingBadge */
export type OrderListingDetailChipProps = OrderListingWaitingBadgeProps & {
  label?: string;
  estimatedLabel?: string;
  infoTooltip?: string | null;
};

/** @deprecated Use OrderListingWaitingBadge */
export function OrderListingDetailChip({
  label,
  estimatedLabel,
  infoTooltip,
  inclusionsTooltip,
  tooltip,
  className,
}: OrderListingDetailChipProps & { tooltip?: string }) {
  return (
    <OrderListingWaitingBadge
      label={label}
      estimatedLabel={estimatedLabel}
      inclusionsTooltip={inclusionsTooltip ?? infoTooltip ?? tooltip}
      className={className}
    />
  );
}
