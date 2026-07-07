import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '../cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full text-xs font-medium px-2 py-0.5',
  {
    variants: {
      variant: {
        blue:    'bg-blue-50   text-blue-700   border border-blue-100',
        green:   'bg-green-50  text-green-700  border border-green-100',
        orange:  'bg-orange-50 text-orange-700 border border-orange-100',
        red:     'bg-red-50    text-red-700    border border-red-100',
        gray:    'bg-gray-100  text-gray-600   border border-gray-200',
        primary: 'bg-primary-50 text-primary-700 border border-primary-100',
      },
    },
    defaultVariants: { variant: 'gray' },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  icon?: React.ReactNode;
}

export function Badge({ className, variant, icon, children, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {icon}
      {children}
    </span>
  );
}
