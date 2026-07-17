'use client';

import * as React from 'react';
import { cn } from '../../cn';
import {
  CheckIcon,
  StarIcon,
  ShieldIcon,
  CarIcon,
  PhoneIcon,
  HeartIcon,
  InfoIcon,
  BadgeCheckIcon,
  FuelIcon,
  LocationIcon,
} from '../icons';

export interface CuratedIcon {
  id: string;
  /** Unicode glyph inserted into the document */
  glyph: string;
  Icon: React.ComponentType<{ size?: number; className?: string }>;
}

export const CURATED_ICONS: CuratedIcon[] = [
  { id: 'check', glyph: '✓', Icon: CheckIcon },
  { id: 'star', glyph: '★', Icon: StarIcon },
  { id: 'shield', glyph: '🛡', Icon: ShieldIcon },
  { id: 'car', glyph: '🚗', Icon: CarIcon },
  { id: 'phone', glyph: '☎', Icon: PhoneIcon },
  { id: 'heart', glyph: '♥', Icon: HeartIcon },
  { id: 'info', glyph: 'ℹ', Icon: InfoIcon },
  { id: 'verified', glyph: '✔', Icon: BadgeCheckIcon },
  { id: 'fuel', glyph: '⛽', Icon: FuelIcon },
  { id: 'location', glyph: '📍', Icon: LocationIcon },
];

export interface IconInsertProps {
  open: boolean;
  onClose: () => void;
  onPick: (icon: CuratedIcon) => void;
  label: string;
  align?: 'left' | 'right';
}

export function IconInsert({ open, onClose, onPick, label, align = 'left' }: IconInsertProps) {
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
        'absolute z-[70] mt-1 w-48 rounded-xl border border-gray-200 bg-white p-2 shadow-lg',
        align === 'right' ? 'right-0' : 'left-0',
      )}
    >
      <div className="grid grid-cols-5 gap-1">
        {CURATED_ICONS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="option"
            title={item.id}
            className="flex h-9 w-9 items-center justify-center rounded-md text-gray-700 hover:bg-gray-100 hover:text-primary-600"
            onClick={() => {
              onPick(item);
              onClose();
            }}
          >
            <item.Icon size={18} />
          </button>
        ))}
      </div>
    </div>
  );
}
