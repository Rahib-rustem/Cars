'use client';

import type { FormEvent, KeyboardEvent } from 'react';
import { Button, Alert, Textarea } from '@/design-system';
import { SendIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';

interface Props {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  disabled?: boolean;
  sending?: boolean;
  error?: string;
  maxLength?: number;
  autoFocus?: boolean;
  /** Tighter padding and a single-line field — listing-detail composer. */
  compact?: boolean;
}

export function InquiryChatComposer({
  value,
  onChange,
  onSend,
  disabled,
  sending,
  error,
  maxLength = 2000,
  autoFocus = false,
  compact = false,
}: Props) {
  const { t } = useI18n();
  const locked = Boolean(disabled);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (locked || sending || !value.trim()) return;
    onSend();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (locked || sending || !value.trim()) return;
      onSend();
    }
  }

  return (
    <div className="shrink-0 border-t border-gray-100 bg-white">
      {error && (
        <div className="px-3 pt-2">
          <Alert variant="error">{error}</Alert>
        </div>
      )}
      <form
        noValidate
        onSubmit={handleSubmit}
        className={compact ? 'flex items-end gap-2 p-2' : 'flex items-end gap-2 p-3'}
      >
        <div className="min-w-0 flex-1">
          <Textarea
            aria-label={t('inquiry.message')}
            placeholder={t('inquiry.composer.placeholder')}
            value={value}
            onChange={(e) => onChange(e.target.value.slice(0, maxLength))}
            onKeyDown={handleKeyDown}
            rows={compact ? 1 : 2}
            disabled={sending || locked}
            autoFocus={autoFocus}
            className={compact ? 'min-h-10 resize-none py-2' : 'min-h-[2.75rem] resize-none'}
          />
        </div>
        <Button
          type="submit"
          size="icon"
          isLoading={sending}
          disabled={sending || locked || !value.trim()}
          aria-label={t('inquiry.send')}
          className={compact ? 'h-10 w-10 shrink-0' : 'h-11 w-11 shrink-0'}
        >
          <SendIcon size={18} />
        </Button>
      </form>
    </div>
  );
}
