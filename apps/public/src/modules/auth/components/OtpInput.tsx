'use client';

import { useRef, useCallback, KeyboardEvent, ClipboardEvent } from 'react';
import { Input, cn } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';

interface OtpInputProps {
  length?: number;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: boolean;
}

export function OtpInput({ length = 6, value, onChange, disabled, error }: OtpInputProps) {
  const { t } = useI18n();
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = value.padEnd(length, '').split('').slice(0, length);

  const focus = (index: number) => inputRefs.current[index]?.focus();

  const update = useCallback(
    (index: number, char: string) => {
      const next = [...digits];
      next[index] = char.slice(-1);
      const joined = next.join('').replace(/\s/g, '');
      onChange(joined);
      if (char && index < length - 1) focus(index + 1);
    },
    [digits, length, onChange]
  );

  function handleKeyDown(index: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace') {
      if (digits[index]) {
        update(index, '');
      } else if (index > 0) {
        focus(index - 1);
        update(index - 1, '');
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      focus(index - 1);
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      focus(index + 1);
    }
  }

  function handlePaste(e: ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    onChange(pasted);
    focus(Math.min(pasted.length, length - 1));
  }

  return (
    <div className="flex gap-2">
      {Array.from({ length }).map((_, i) => (
        <Input
          key={i}
          ref={(el) => { inputRefs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          // the phone offers the SMS code on the first box; paste spreads it over all six
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          aria-label={t('auth.otp.digitLabel', { n: String(i + 1), total: String(length) })}
          value={digits[i] ?? ''}
          disabled={disabled}
          onChange={(e) => update(i, e.target.value.replace(/\D/g, ''))}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          className={cn(
            'h-12 w-12 rounded-xl border-2 px-0 text-center text-lg font-semibold transition-all',
            digits[i]
              ? 'border-primary-600 bg-primary-50 text-primary-700'
              : 'border-gray-200 bg-white text-gray-900',
            error && 'border-red-400 bg-red-50',
            disabled && 'cursor-not-allowed opacity-50',
            'focus:border-primary-600 focus:ring-1 focus:ring-primary-600/40',
          )}
        />
      ))}
    </div>
  );
}
