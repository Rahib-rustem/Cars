import { cn } from '../../cn';

export interface OrderListingGalleryBadgeProps {
  label: string;
  className?: string;
}

/** High-contrast violet pill on gallery photos — same surface as listing cards. */
export function OrderListingGalleryBadge({ label, className }: OrderListingGalleryBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md bg-violet-600 px-2.5 py-1 text-xs font-semibold text-white shadow-sm',
        className,
      )}
    >
      {label}
    </span>
  );
}
