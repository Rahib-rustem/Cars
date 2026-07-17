'use client';

import * as React from 'react';
import { cn } from '../../cn';
import { LinkIcon, UploadIcon, XIcon } from '../icons';

export type FileUploadVariant = 'default' | 'compact' | 'avatar' | 'cover';

export interface FileUploadLabels {
  dropHint: string;
  browse: string;
  orPasteUrl: string;
  urlPlaceholder: string;
  addUrl: string;
  uploading: string;
  remove: string;
  maxReached?: string;
}

export interface FileUploadProps {
  /** Single URL or list of URLs already hosted on our storage */
  value: string | string[];
  onChange: (value: string | string[]) => void;
  /** Upload local file → returns our public URL */
  onUploadFile: (file: File) => Promise<string>;
  /** Import remote URL → backend fetches & stores → returns our public URL */
  onImportUrl: (url: string) => Promise<string>;
  multiple?: boolean;
  maxFiles?: number;
  accept?: string;
  variant?: FileUploadVariant;
  disabled?: boolean;
  labels: FileUploadLabels;
  className?: string;
  onError?: (message: string) => void;
}

function asList(value: string | string[]): string[] {
  if (Array.isArray(value)) return value.filter(Boolean);
  return value ? [value] : [];
}

export function FileUpload({
  value,
  onChange,
  onUploadFile,
  onImportUrl,
  multiple = false,
  maxFiles = 1,
  accept = 'image/jpeg,image/png,image/webp',
  variant = 'default',
  disabled = false,
  labels,
  className,
  onError,
}: FileUploadProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [urlDraft, setUrlDraft] = React.useState('');
  const [showUrl, setShowUrl] = React.useState(false);

  const urls = asList(value);
  const atMax = urls.length >= maxFiles;
  const canAdd = !disabled && !busy && !atMax;
  const hasFiles = urls.length > 0;

  function commit(next: string[]) {
    if (multiple) onChange(next.slice(0, maxFiles));
    else onChange(next[0] ?? '');
  }

  async function processFiles(files: FileList | File[]) {
    if (!canAdd) {
      if (atMax && labels.maxReached) onError?.(labels.maxReached);
      return;
    }
    const list = Array.from(files).slice(0, maxFiles - urls.length);
    if (!list.length) return;

    setBusy(true);
    try {
      const uploaded: string[] = [];
      for (const file of list) {
        uploaded.push(await onUploadFile(file));
      }
      commit([...urls, ...uploaded]);
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'upload failed');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  async function handleImportUrl(e: React.FormEvent) {
    e.preventDefault();
    const raw = urlDraft.trim();
    if (!raw || !canAdd) return;
    setBusy(true);
    try {
      const publicUrl = await onImportUrl(raw);
      commit([...urls, publicUrl]);
      setUrlDraft('');
      setShowUrl(false);
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'import failed');
    } finally {
      setBusy(false);
    }
  }

  function removeAt(index: number) {
    commit(urls.filter((_, i) => i !== index));
  }

  const openPicker = () => {
    if (canAdd) inputRef.current?.click();
  };

  /** Compact single-line dropzone — used for empty and add-more states */
  const addZone = (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={!canAdd}
      title={labels.dropHint}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openPicker();
        }
      }}
      onClick={openPicker}
      onDragEnter={(e) => {
        e.preventDefault();
        if (canAdd) setDragging(true);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        if (canAdd) setDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        if (canAdd && e.dataTransfer.files?.length) {
          void processFiles(e.dataTransfer.files);
        }
      }}
      className={cn(
        'flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-dashed px-2.5 text-xs transition',
        variant === 'avatar' && !hasFiles && 'h-20 w-20 flex-col justify-center px-1',
        dragging
          ? 'border-primary-500 bg-primary-50 text-primary-700'
          : 'border-gray-300 bg-gray-50 text-gray-600 hover:border-primary-400 hover:bg-primary-50/50',
        !canAdd && 'cursor-not-allowed opacity-50',
      )}
    >
      {busy ? (
        <span className="font-medium">{labels.uploading}</span>
      ) : (
        <>
          <UploadIcon size={14} className="shrink-0 text-gray-400" />
          <span className="truncate font-medium text-primary-600">{labels.browse}</span>
          {variant !== 'avatar' && (
            <span className="truncate text-gray-400">{labels.dropHint}</span>
          )}
        </>
      )}
    </div>
  );

  return (
    <div className={cn('space-y-1.5', className)}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        tabIndex={-1}
        disabled={!canAdd}
        onChange={(e) => {
          if (e.target.files?.length) void processFiles(e.target.files);
        }}
      />

      {hasFiles && (
        <div
          className={cn(
            'grid gap-1.5',
            variant === 'avatar' && 'max-w-[5rem] grid-cols-1',
            variant === 'cover' && 'grid-cols-3 sm:grid-cols-4',
            (variant === 'default' || variant === 'compact') && 'grid-cols-3 sm:grid-cols-4',
          )}
        >
          {urls.map((url, index) => (
            <div
              key={`${url}-${index}`}
              className={cn(
                'group relative overflow-hidden rounded-md border border-gray-200 bg-gray-50',
                variant === 'avatar' && 'aspect-square',
                variant === 'cover' && 'aspect-[16/10]',
                (variant === 'default' || variant === 'compact') && 'aspect-[4/3]',
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt=""
                className={cn(
                  'h-full w-full',
                  variant === 'avatar' ? 'object-contain p-1' : 'object-cover',
                )}
              />
              {!disabled && (
                <button
                  type="button"
                  aria-label={labels.remove}
                  onClick={() => removeAt(index)}
                  className="absolute right-0.5 top-0.5 rounded bg-black/55 p-0.5 text-white opacity-100 transition hover:bg-black/75 sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <XIcon size={11} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {canAdd && addZone}

      {canAdd && (
        <div>
          {!showUrl ? (
            <button
              type="button"
              onClick={() => setShowUrl(true)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-500 transition hover:text-primary-600"
            >
              <LinkIcon size={12} />
              {labels.orPasteUrl}
            </button>
          ) : (
            <form onSubmit={handleImportUrl} className="flex gap-1.5">
              <input
                type="url"
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                placeholder={labels.urlPlaceholder}
                disabled={busy}
                className="h-8 flex-1 rounded-md border border-gray-200 bg-white px-2 text-xs text-gray-900 outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20"
              />
              <button
                type="submit"
                disabled={busy || !urlDraft.trim()}
                className="inline-flex h-8 shrink-0 items-center justify-center rounded-md bg-primary-600 px-2.5 text-xs font-medium text-white transition hover:bg-primary-700 disabled:opacity-50"
              >
                {labels.addUrl}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
