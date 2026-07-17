'use client';

import * as React from 'react';
import { cn } from '../../cn';

const EMOJIS = [
  '😀', '😁', '😊', '👍', '👎', '👏', '🙌', '🔥',
  '⭐', '✨', '💯', '✅', '❌', '⚠️', '💡', '📌',
  '🚗', '🚙', '🏎️', '🔑', '🛠️', '💰', '📍', '📞',
  '❤️', '💙', '💚', '🧡', '🖤', '⚡', '🆕', '✔️',
];

export interface EmojiPickerProps {
  open: boolean;
  onClose: () => void;
  onPick: (emoji: string) => void;
  label: string;
  align?: 'left' | 'right';
}

export function EmojiPicker({ open, onClose, onPick, label, align = 'left' }: EmojiPickerProps) {
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={ref}
      role="listbox"
      aria-label={label}
      className={cn(
        'absolute z-[70] mt-1 w-56 rounded-xl border border-gray-200 bg-white p-2 shadow-lg',
        align === 'right' ? 'right-0' : 'left-0',
      )}
    >
      <div className="grid grid-cols-8 gap-0.5">
        {EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            role="option"
            className="flex h-8 w-8 items-center justify-center rounded-md text-base hover:bg-gray-100"
            onClick={() => {
              onPick(emoji);
              onClose();
            }}
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}
