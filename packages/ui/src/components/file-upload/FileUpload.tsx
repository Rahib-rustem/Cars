'use client';

import * as React from 'react';
import { urlToImageFile } from '@cars/shared/media';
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
  invalidUrl?: string;
}

export interface FileUploadProps {
  /** Single URL or list of URLs already hosted on our storage */
  value: string | string[];
  onChange: (value: string | string[]) => void;
  /** Upload local file → returns our public URL */
  onUploadFile: (file: File) => Promise<string>;
  validateFile?: (file: File) => Promise<void>;
  /**
   * Server-side import fallback when the browser cannot fetch the remote URL (CORS).
   * Prefer client fetch → File → onUploadFile when possible.
   */
  onImportUrl: (url: string) => Promise<string>;
  multiple?: boolean;
  maxFiles?: number;
  accept?: string;
  variant?: FileUploadVariant;
  disabled?: boolean;
  labels: FileUploadLabels;
  className?: string;
  onError?: (message: string) => void;
  /**
   * Stage picked files as local blob previews only — the real upload runs when the parent
   * calls the imperative `flush()` handle (e.g. on form submit), not on file pick.
   */
  deferUpload?: boolean;
}

export interface FileUploadHandle {
  /**
   * Uploads any locally-staged files, replacing their blob preview with the real hosted URL.
   * Returns the resulting value directly — don't rely on `onChange`/state having landed yet.
   */
  flush: () => Promise<string | string[]>;
  hasPending: () => boolean;
}

type PendingPreview = { id: string; src: string };

function asList(value: string | string[]): string[] {
  if (Array.isArray(value)) return value.filter(Boolean);
  return value ? [value] : [];
}

function isPdfUrl(url: string): boolean {
  try {
    const path = new URL(url, 'http://localhost').pathname.toLowerCase();
    return path.endsWith('.pdf');
  } catch {
    return url.toLowerCase().split('?')[0].endsWith('.pdf');
  }
}

function fileLabelFromUrl(url: string): string {
  try {
    const name = decodeURIComponent(new URL(url, 'http://localhost').pathname.split('/').pop() || '');
    return name || 'PDF';
  } catch {
    return 'PDF';
  }
}

function FileUploadInner(
  {
    value,
    onChange,
    onUploadFile,
    validateFile,
    onImportUrl,
    multiple = false,
    maxFiles = 1,
    accept = 'image/jpeg,image/png,image/webp',
    variant = 'default',
    disabled = false,
    labels,
    className,
    onError,
    deferUpload = false,
  }: FileUploadProps,
  ref: React.ForwardedRef<FileUploadHandle>,
) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const urlsRef = React.useRef<string[]>([]);
  const pendingFilesRef = React.useRef<Map<string, File>>(new Map());
  const pendingRef = React.useRef<PendingPreview[]>([]);
  const [dragging, setDragging] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [urlDraft, setUrlDraft] = React.useState('');
  const [showUrl, setShowUrl] = React.useState(false);
  /** Local-only previews while a remote URL is being uploaded as a File */
  const [pending, setPending] = React.useState<PendingPreview[]>([]);
  pendingRef.current = pending;

  const urls = asList(value);
  urlsRef.current = urls;
  const displayUrls = [...urls, ...pending.map((p) => p.src)];
  const atMax = displayUrls.length >= maxFiles;
  const canAdd = !disabled && !busy && !atMax;
  const hasFiles = displayUrls.length > 0;

  // Deferred blob previews must not leak if the form is closed/unmounted before submit.
  React.useEffect(() => {
    return () => {
      pendingFilesRef.current.forEach((_file, id) => {
        const match = pendingRef.current.find((p) => p.id === id);
        if (match?.src.startsWith('blob:')) URL.revokeObjectURL(match.src);
      });
    };
  }, []);

  React.useImperativeHandle(ref, () => ({
    hasPending: () => pendingFilesRef.current.size > 0,
    async flush() {
      if (pendingFilesRef.current.size === 0) {
        return multiple ? urlsRef.current : (urlsRef.current[0] ?? '');
      }
      const entries = [...pendingFilesRef.current.entries()];
      setBusy(true);
      try {
        const uploaded: { id: string; url: string }[] = [];
        for (const [id, file] of entries) {
          const url = await onUploadFile(file);
          uploaded.push({ id, url });
        }
        const uploadedIds = new Set(uploaded.map((u) => u.id));
        setPending((prev) => {
          prev.filter((p) => uploadedIds.has(p.id)).forEach((p) => URL.revokeObjectURL(p.src));
          return prev.filter((p) => !uploadedIds.has(p.id));
        });
        uploaded.forEach(({ id }) => pendingFilesRef.current.delete(id));
        const next = [...urlsRef.current, ...uploaded.map((u) => u.url)];
        commit(next);
        return multiple ? next.slice(0, maxFiles) : (next[0] ?? '');
      } finally {
        setBusy(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [onUploadFile]);

  function commit(next: string[]) {
    if (multiple) onChange(next.slice(0, maxFiles));
    else onChange(next[0] ?? '');
  }

  async function processFiles(files: FileList | File[]) {
    if (!canAdd) {
      if (atMax && labels.maxReached) onError?.(labels.maxReached);
      return;
    }
    const list = Array.from(files).slice(0, maxFiles - displayUrls.length);
    if (!list.length) return;

    if (validateFile) {
      setBusy(true);
      try {
        for (const file of list) await validateFile(file);
      } catch (error) {
        onError?.(error instanceof Error ? error.message : String(error));
        if (inputRef.current) inputRef.current.value = '';
        return;
      } finally {
        setBusy(false);
      }
    }
    if (deferUpload) {
      const newPending: PendingPreview[] = list.map((file) => {
        const id = `pending-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        pendingFilesRef.current.set(id, file);
        return { id, src: URL.createObjectURL(file) };
      });
      setPending((prev) => [...prev, ...newPending]);
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    setBusy(true);
    try {
      const uploaded: string[] = [];
      for (const file of list) {
        uploaded.push(await onUploadFile(file));
      }
      commit([...urlsRef.current, ...uploaded]);
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'upload failed');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  /**
   * Paste URL → show preview immediately (local pending) → the browser downloads it and it goes up
   * as a normal File: validateFile, then onUploadFile. Only when the browser cannot download it
   * (CORS, unreachable) does the server fetch it (onImportUrl). Before 2026-10-31 any upload
   * failure fell back to onImportUrl too — a duplicate or a refused file went up by the other road,
   * and validateFile never ran on a pasted link.
   * Uses a nested-form-free UI so parent forms never reload the page.
   */
  async function handleAddUrl(e: React.MouseEvent | React.KeyboardEvent) {
    e.preventDefault();
    e.stopPropagation();
    const raw = urlDraft.trim();
    if (!raw || !canAdd) return;

    try {
      const parsed = new URL(raw);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error('invalid');
      }
    } catch {
      onError?.(labels.invalidUrl ?? 'Invalid URL');
      return;
    }

    const previewId = `pending-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setBusy(true);
    setPending((prev) => [...prev, { id: previewId, src: raw }]);
    setUrlDraft('');
    setShowUrl(false);

    try {
      let file: File | null;
      try {
        file = await urlToImageFile(raw);
      } catch {
        file = null; // the browser may not read it (CORS) — the server fetches it instead
      }
      let publicUrl: string;
      if (file) {
        if (validateFile) await validateFile(file);
        publicUrl = await onUploadFile(file);
      } else {
        publicUrl = await onImportUrl(raw);
      }
      setPending((prev) => prev.filter((p) => p.id !== previewId));
      commit([...urlsRef.current, publicUrl]);
    } catch (err) {
      setPending((prev) => prev.filter((p) => p.id !== previewId));
      onError?.(err instanceof Error ? err.message : 'import failed');
    } finally {
      setBusy(false);
    }
  }

  function removeAt(index: number) {
    if (index < urls.length) {
      commit(urls.filter((_, i) => i !== index));
      return;
    }
    const pendingIndex = index - urls.length;
    const removed = pending[pendingIndex];
    if (removed) {
      pendingFilesRef.current.delete(removed.id);
      if (removed.src.startsWith('blob:')) URL.revokeObjectURL(removed.src);
    }
    setPending((prev) => prev.filter((_, i) => i !== pendingIndex));
  }

  const openPicker = () => {
    if (canAdd) inputRef.current?.click();
  };

  // Logo/cover get a large, obvious dropzone when empty — a thin pill reads as an
  // afterthought for what's often the first thing filled in on a business profile.
  // Once something's uploaded it shrinks to the compact "add more" pill below.
  const bigEmptyState = (variant === 'avatar' || variant === 'cover') && !hasFiles;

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
        'flex cursor-pointer items-center transition',
        bigEmptyState
          ? cn(
              'flex-col justify-center gap-2 rounded-2xl border-2 border-dashed text-center',
              variant === 'avatar' ? 'h-32 w-32 p-3' : 'h-40 w-full p-4',
            )
          : 'h-9 gap-1.5 rounded-md border border-dashed px-2.5 text-xs',
        dragging
          ? 'border-primary-500 bg-primary-50 text-primary-700'
          : 'border-gray-300 bg-gray-50 text-gray-600 hover:border-primary-400 hover:bg-primary-50/50',
        !canAdd && 'cursor-not-allowed opacity-50',
      )}
    >
      {busy ? (
        <span className="font-medium">{labels.uploading}</span>
      ) : bigEmptyState ? (
        <>
          <span
            className={cn(
              'flex shrink-0 items-center justify-center rounded-full bg-white text-primary-600 shadow-sm',
              variant === 'avatar' ? 'h-10 w-10' : 'h-12 w-12',
            )}
          >
            <UploadIcon size={variant === 'avatar' ? 18 : 20} />
          </span>
          <span className="text-sm font-semibold text-primary-600">{labels.browse}</span>
          <span className="line-clamp-2 px-1 text-xs text-gray-400">{labels.dropHint}</span>
        </>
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
    // relative: holds the sr-only (absolute) input inside the field, not at the page root
    <div className={cn('relative space-y-1.5', className)}>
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
            variant === 'avatar' && 'max-w-32 grid-cols-1',
            variant === 'cover' && 'grid-cols-3 sm:grid-cols-4',
            (variant === 'default' || variant === 'compact') && 'grid-cols-3 sm:grid-cols-4',
          )}
        >
          {displayUrls.map((url, index) => (
            <div
              key={`${url}-${index}`}
              className={cn(
                'group relative overflow-hidden border border-gray-200 bg-gray-50',
                variant === 'avatar' && 'aspect-square rounded-2xl',
                variant === 'cover' && 'aspect-[16/10] rounded-md',
                (variant === 'default' || variant === 'compact') && 'aspect-[4/3] rounded-md',
                index >= urls.length && 'ring-1 ring-primary-300',
              )}
            >
              {isPdfUrl(url) ? (
                <div className="flex h-full w-full flex-col items-center justify-center gap-1 px-2 text-center">
                  <UploadIcon size={18} className="text-primary-600" />
                  <span className="line-clamp-2 break-all text-[10px] font-medium text-gray-700">
                    {fileLabelFromUrl(url)}
                  </span>
                </div>
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={url}
                  alt=""
                  className={cn(
                    'h-full w-full',
                    variant === 'avatar' ? 'object-contain p-1' : 'object-cover',
                  )}
                />
              )}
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
            <div className="flex gap-1.5">
              <input
                type="url"
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    void handleAddUrl(e);
                  }
                }}
                placeholder={labels.urlPlaceholder}
                disabled={busy}
                className="h-8 flex-1 rounded-md border border-gray-200 bg-white px-2 text-xs text-gray-900 outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20"
              />
              <button
                type="button"
                disabled={busy || !urlDraft.trim()}
                onClick={(e) => void handleAddUrl(e)}
                className="inline-flex h-8 shrink-0 items-center justify-center rounded-md bg-primary-600 px-2.5 text-xs font-medium text-white transition hover:bg-primary-700 disabled:opacity-50"
              >
                {labels.addUrl}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export const FileUpload = React.forwardRef<FileUploadHandle, FileUploadProps>(FileUploadInner);
