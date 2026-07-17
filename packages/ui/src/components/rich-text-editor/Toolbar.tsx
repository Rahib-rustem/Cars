'use client';

import * as React from 'react';
import type { Editor } from '@tiptap/react';
import { cn } from '../../cn';
import { LinkIcon, ListIcon, SparkleIcon } from '../icons';
import { EmojiPicker } from './EmojiPicker';
import { IconInsert, type CuratedIcon } from './IconInsert';
import type { RichTextEditorLabels } from './types';

const COLOR_SWATCHES = [
  { key: 'default', color: null as string | null },
  { key: 'gray', color: '#4b5563' },
  { key: 'black', color: '#111827' },
  { key: 'primary', color: '#ea580c' },
  { key: 'red', color: '#dc2626' },
  { key: 'green', color: '#16a34a' },
  { key: 'blue', color: '#2563eb' },
  { key: 'amber', color: '#d97706' },
];

function ToolBtn({
  active,
  disabled,
  onClick,
  label,
  children,
  className,
}: {
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        'inline-flex h-8 min-w-8 items-center justify-center rounded-md px-1.5 text-sm font-semibold transition-colors',
        'disabled:pointer-events-none disabled:opacity-40',
        active
          ? 'bg-primary-50 text-primary-700'
          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900',
        className,
      )}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <span className="mx-0.5 h-5 w-px shrink-0 bg-gray-200" aria-hidden />;
}

export interface ToolbarProps {
  editor: Editor;
  labels: RichTextEditorLabels;
  disabled?: boolean;
}

export function Toolbar({ editor, labels, disabled }: ToolbarProps) {
  const [linkOpen, setLinkOpen] = React.useState(false);
  const [linkUrl, setLinkUrl] = React.useState('');
  const [colorOpen, setColorOpen] = React.useState(false);
  const [emojiOpen, setEmojiOpen] = React.useState(false);
  const [iconOpen, setIconOpen] = React.useState(false);
  const linkRef = React.useRef<HTMLDivElement>(null);
  const colorRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (linkRef.current && !linkRef.current.contains(e.target as Node)) setLinkOpen(false);
      if (colorRef.current && !colorRef.current.contains(e.target as Node)) setColorOpen(false);
    }
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  function openLink() {
    const prev = editor.getAttributes('link').href as string | undefined;
    setLinkUrl(prev ?? 'https://');
    setLinkOpen(true);
    setColorOpen(false);
    setEmojiOpen(false);
    setIconOpen(false);
  }

  function applyLink() {
    const url = linkUrl.trim();
    if (!url || url === 'https://') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
    } else {
      editor
        .chain()
        .focus()
        .extendMarkRange('link')
        .setLink({ href: url, target: '_blank', rel: 'noopener noreferrer' })
        .run();
    }
    setLinkOpen(false);
  }

  function insertEmoji(emoji: string) {
    editor.chain().focus().insertContent(emoji).run();
  }

  function insertIcon(icon: CuratedIcon) {
    // Insert unicode only — TipTap has no custom span node; HTML spans get stored as escaped text.
    editor.chain().focus().insertContent(`${icon.glyph} `).run();
  }

  return (
    <div className="flex flex-wrap items-center gap-0.5 border-b border-gray-200 bg-gray-50 px-2 py-1.5">
      <ToolBtn
        label={labels.bold}
        active={editor.isActive('bold')}
        disabled={disabled}
        onClick={() => editor.chain().focus().toggleBold().run()}
      >
        B
      </ToolBtn>
      <ToolBtn
        label={labels.italic}
        active={editor.isActive('italic')}
        disabled={disabled}
        onClick={() => editor.chain().focus().toggleItalic().run()}
        className="italic"
      >
        I
      </ToolBtn>
      <ToolBtn
        label={labels.underline}
        active={editor.isActive('underline')}
        disabled={disabled}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        className="underline"
      >
        U
      </ToolBtn>

      <Divider />

      <ToolBtn
        label={labels.heading2}
        active={editor.isActive('heading', { level: 2 })}
        disabled={disabled}
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
      >
        H2
      </ToolBtn>
      <ToolBtn
        label={labels.heading3}
        active={editor.isActive('heading', { level: 3 })}
        disabled={disabled}
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
      >
        H3
      </ToolBtn>

      <Divider />

      <ToolBtn
        label={labels.bulletList}
        active={editor.isActive('bulletList')}
        disabled={disabled}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      >
        <ListIcon size={16} />
      </ToolBtn>
      <ToolBtn
        label={labels.orderedList}
        active={editor.isActive('orderedList')}
        disabled={disabled}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      >
        <span className="text-xs font-bold leading-none">1.</span>
      </ToolBtn>

      <Divider />

      <div className="relative" ref={linkRef}>
        <ToolBtn
          label={labels.link}
          active={editor.isActive('link') || linkOpen}
          disabled={disabled}
          onClick={openLink}
        >
          <LinkIcon size={16} />
        </ToolBtn>
        {linkOpen && (
          <div className="absolute left-0 z-[70] mt-1 flex w-64 gap-1 rounded-xl border border-gray-200 bg-white p-2 shadow-lg">
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder={labels.linkPlaceholder}
              className="h-8 flex-1 rounded-md border border-gray-200 px-2 text-sm focus:border-primary-600 focus:outline-none focus:ring-1 focus:ring-primary-600"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  applyLink();
                }
              }}
              autoFocus
            />
            <button
              type="button"
              className="h-8 shrink-0 rounded-md bg-primary-600 px-2.5 text-xs font-medium text-white hover:bg-primary-700"
              onClick={applyLink}
            >
              {labels.addLink}
            </button>
          </div>
        )}
      </div>

      <div className="relative" ref={colorRef}>
        <ToolBtn
          label={labels.textColor}
          active={colorOpen}
          disabled={disabled}
          onClick={() => {
            setColorOpen((v) => !v);
            setLinkOpen(false);
            setEmojiOpen(false);
            setIconOpen(false);
          }}
        >
          <span className="flex flex-col items-center leading-none">
            <span className="text-xs font-bold">A</span>
            <span
              className="mt-0.5 h-0.5 w-3.5 rounded-full bg-primary-600"
              style={{
                backgroundColor:
                  (editor.getAttributes('textStyle').color as string | undefined) ?? '#ea580c',
              }}
            />
          </span>
        </ToolBtn>
        {colorOpen && (
          <div className="absolute left-0 z-[70] mt-1 flex gap-1 rounded-xl border border-gray-200 bg-white p-2 shadow-lg">
            {COLOR_SWATCHES.map((swatch) => (
              <button
                key={swatch.key}
                type="button"
                title={swatch.key}
                className={cn(
                  'h-6 w-6 rounded-full border border-gray-200',
                  swatch.color == null && 'bg-white',
                )}
                style={swatch.color ? { backgroundColor: swatch.color } : undefined}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  if (swatch.color == null) {
                    editor.chain().focus().unsetColor().run();
                  } else {
                    editor.chain().focus().setColor(swatch.color).run();
                  }
                  setColorOpen(false);
                }}
              />
            ))}
          </div>
        )}
      </div>

      <Divider />

      <div className="relative">
        <ToolBtn
          label={labels.emoji}
          active={emojiOpen}
          disabled={disabled}
          onClick={() => {
            setEmojiOpen((v) => !v);
            setIconOpen(false);
            setLinkOpen(false);
            setColorOpen(false);
          }}
        >
          <span className="text-base leading-none">☺</span>
        </ToolBtn>
        <EmojiPicker
          open={emojiOpen}
          onClose={() => setEmojiOpen(false)}
          onPick={insertEmoji}
          label={labels.emoji}
        />
      </div>

      <div className="relative">
        <ToolBtn
          label={labels.icon}
          active={iconOpen}
          disabled={disabled}
          onClick={() => {
            setIconOpen((v) => !v);
            setEmojiOpen(false);
            setLinkOpen(false);
            setColorOpen(false);
          }}
        >
          <SparkleIcon size={16} />
        </ToolBtn>
        <IconInsert
          open={iconOpen}
          onClose={() => setIconOpen(false)}
          onPick={insertIcon}
          label={labels.icon}
        />
      </div>
    </div>
  );
}
