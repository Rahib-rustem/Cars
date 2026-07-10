/**
 * Design tokens — consumed by tailwind.config.ts in each app.
 * Single source of truth for color, spacing, typography, etc.
 */
export const tokens = {
  colors: {
    primary: {
      50:  '#fff7ed',
      100: '#ffedd5',
      200: '#fed7aa',
      300: '#fdba74',
      400: '#fb923c',
      500: '#f97316',
      600: '#ea580c',   // brand primary — warm automotive orange
      700: '#c2410c',
      800: '#9a3412',
      900: '#7c2d12',
    },
    success: {
      50:  '#f0fdf4',
      500: '#22c55e',
      600: '#16a34a',
    },
    warning: {
      50:  '#fffbeb',
      500: '#f59e0b',
      600: '#d97706',
    },
    error: {
      50:  '#fef2f2',
      500: '#ef4444',
      600: '#dc2626',
    },
    gray: {
      50:  '#f9fafb',
      100: '#f3f4f6',
      200: '#e5e7eb',
      300: '#d1d5db',
      400: '#9ca3af',
      500: '#6b7280',
      600: '#4b5563',
      700: '#374151',
      800: '#1f2937',
      900: '#111827',
    },
  },
  fontFamily: {
    sans: ['Inter', 'system-ui', 'sans-serif'] as string[],
  },
  borderRadius: {
    sm:   '6px',
    md:   '8px',
    lg:   '12px',
    xl:   '16px',
    '2xl':'20px',
    full: '9999px',
  },
  boxShadow: {
    card:  '0 1px 3px 0 rgb(0 0 0 / 0.08), 0 1px 2px -1px rgb(0 0 0 / 0.05)',
    'card-hover': '0 4px 12px 0 rgb(0 0 0 / 0.12)',
    modal: '0 20px 60px -10px rgb(0 0 0 / 0.25)',
    glow:  '0 0 0 3px rgb(234 88 12 / 0.25), 0 8px 24px -4px rgb(234 88 12 / 0.35)',
  },
} as const;
