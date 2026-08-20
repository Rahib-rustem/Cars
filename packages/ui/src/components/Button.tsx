import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '../cn';
import { Spinner } from './Spinner';

/**
 * Border color convention: gray-200 (see `secondary` below) is the default for any
 * bordered/structural element (buttons, cards, dividers, dropdowns). A primary-tinted
 * border is reserved for the rare element that should visually announce itself as an
 * accent/CTA — apply it as a one-off className override, not a new variant, so it stays
 * intentional rather than becoming a second default.
 *
 * Selectable-chip states (variant="ghost" + custom className, e.g. create-listing pickers)
 * follow one of two families — both rounded-xl, pick by what the chip visually is, don't mix:
 *   - Card chip (rich content: logo/image/description, one clear "this is chosen" moment):
 *     border-2, rest border-gray-100, hover:border-primary-200, selected border-primary-500.
 *   - Plain-text chip (a single label, no media — ChipPicker/ExtrasPicker):
 *     border (1px), rest border-gray-200, hover:border-primary-300, selected border-primary-500
 *     + text-primary-700.
 * Selected is always border-primary-500 in both families — never a lighter primary shade.
 */
const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 select-none',
  {
    variants: {
      variant: {
        primary:   'bg-primary-600 text-white hover:bg-primary-700 active:bg-primary-800 shadow-sm',
        secondary: 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 active:bg-gray-100 shadow-sm',
        ghost:     'text-gray-600 hover:bg-gray-100 active:bg-gray-200',
        danger:    'bg-red-600 text-white hover:bg-red-700 active:bg-red-800 shadow-sm',
        link:      'text-primary-600 hover:underline p-0 h-auto',
      },
      size: {
        // Keep compact desktop density while preserving a 44px touch target
        // on narrow/touch-first layouts.
        sm:  'h-11 px-3 text-sm sm:h-8',
        md:  'h-11 px-4 text-sm sm:h-10',
        lg:  'h-12 px-6  text-base',
        xl:  'h-14 px-8  text-base',
        icon: 'h-11 w-11 sm:h-10 sm:w-10',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  /** Merge button styles onto the single child element (e.g. Next.js Link). */
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, isLoading, leftIcon, rightIcon, children, disabled, asChild, ...props }, ref) => {
    const classes = cn(buttonVariants({ variant, size }), className);

    if (asChild && React.isValidElement(children)) {
      const child = children as React.ReactElement<{ className?: string }>;
      return React.cloneElement(child, {
        ...props,
        className: cn(classes, child.props.className),
      });
    }

    return (
      <button
        ref={ref}
        className={classes}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading ? <Spinner size={16} /> : leftIcon}
        {children}
        {!isLoading && rightIcon}
      </button>
    );
  }
);
Button.displayName = 'Button';
