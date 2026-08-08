'use client';

import * as React from 'react';
import { cn } from '../cn';
import { Input } from './Input';
import { Button } from './Button';
import { LocationIcon, XIcon } from './icons';

export interface AddressChipInputLabels {
  add: string;
  remove: string;
}

export interface AddressChipInputProps {
  value: string[];
  onChange: (addresses: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
  error?: string;
  labels: AddressChipInputLabels;
}

/** Multiple branch addresses — type one, press Enter/Add, remove any as a chip. */
export function AddressChipInput({
  value,
  onChange,
  placeholder,
  disabled,
  error,
  labels,
}: AddressChipInputProps) {
  const [draft, setDraft] = React.useState('');

  function addAddress() {
    const trimmed = draft.trim();
    if (!trimmed || value.includes(trimmed)) {
      setDraft('');
      return;
    }
    onChange([...value, trimmed]);
    setDraft('');
  }

  function removeAt(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  return (
    <div className="flex flex-col gap-2">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((address, index) => (
            <span
              key={`${address}-${index}`}
              className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-gray-200 bg-gray-50 py-1.5 pl-3 pr-2 text-sm text-gray-700"
            >
              <LocationIcon size={14} className="shrink-0 text-gray-400" />
              <span className="min-w-0 truncate">{address}</span>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => removeAt(index)}
                  aria-label={labels.remove}
                  className="shrink-0 rounded-full p-0.5 text-gray-400 transition hover:bg-gray-200 hover:text-gray-700"
                >
                  <XIcon size={12} />
                </button>
              )}
            </span>
          ))}
        </div>
      )}
      {!disabled && (
        <div className="flex gap-2">
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addAddress();
              }
            }}
            placeholder={placeholder}
            error={error}
            className="flex-1"
          />
          <Button
            type="button"
            variant="secondary"
            onClick={addAddress}
            disabled={!draft.trim()}
            className={cn('shrink-0', error && 'self-start')}
          >
            {labels.add}
          </Button>
        </div>
      )}
    </div>
  );
}
