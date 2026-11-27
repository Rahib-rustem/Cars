import type { Config } from 'tailwindcss';
import { tokens } from '@cars/ui/tokens';

const config: Config = {
  content: [
    './src/**/*.{ts,tsx}',
    '../../packages/ui/src/**/*.{ts,tsx}',
    '../../packages/listing-form/src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: tokens.colors.primary,
        success: tokens.colors.success,
        warning: tokens.colors.warning,
        error:   tokens.colors.error,
      },
      // next/font sets --font-inter; without it, Inter woff2 is preloaded but never applied.
      fontFamily: {
        ...tokens.fontFamily,
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      borderRadius: tokens.borderRadius,
      boxShadow: tokens.boxShadow,
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        slideInLeft: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(0)' },
        },
      },
      animation: {
        fadeIn: 'fadeIn 0.35s ease-out both',
        shimmer: 'shimmer 1.4s ease-in-out infinite',
        slideInLeft: 'slideInLeft 0.2s ease-out both',
      },
    },
  },
  plugins: [],
};

export default config;
