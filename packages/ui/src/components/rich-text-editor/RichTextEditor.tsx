'use client';

import * as React from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import TextStyle from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import Placeholder from '@tiptap/extension-placeholder';
import { cn } from '../../cn';
import { Toolbar } from './Toolbar';
import { sanitizeHtml } from './sanitize';
import { RICH_TEXT_PROSE_CLASS } from './proseStyles';
import type { RichTextEditorLabels } from './types';

export type { RichTextEditorLabels };

export interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  labels: RichTextEditorLabels;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  minHeight?: number;
  error?: string;
  required?: boolean;
  className?: string;
  id?: string;
}

export function RichTextEditor({
  value,
  onChange,
  labels,
  label,
  placeholder,
  disabled = false,
  minHeight = 140,
  error,
  required,
  className,
  id,
}: RichTextEditorProps) {
  const inputId = id ?? React.useId();
  const lastEmitted = React.useRef(value);
  const placeholderText = placeholder ?? labels.placeholder ?? '';

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        blockquote: false,
        horizontalRule: false,
      }),
      Underline,
      TextStyle,
      Color,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          target: '_blank',
          rel: 'noopener noreferrer',
        },
      }),
      Placeholder.configure({
        placeholder: placeholderText,
      }),
    ],
    content: sanitizeHtml(value || ''),
    editable: !disabled,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        id: inputId,
        class: cn(
          'block w-full px-3 py-2.5 outline-none focus:outline-none',
          RICH_TEXT_PROSE_CLASS,
        ),
        style: `min-height: ${minHeight}px`,
      },
    },
    onUpdate: ({ editor: ed }) => {
      const html = sanitizeHtml(ed.getHTML());
      lastEmitted.current = html;
      onChange(html);
    },
  });

  React.useEffect(() => {
    if (!editor) return;
    editor.setEditable(!disabled);
  }, [editor, disabled]);

  React.useEffect(() => {
    if (!editor) return;
    const next = sanitizeHtml(value || '');
    if (next === lastEmitted.current) return;
    editor.commands.setContent(next || '', false);
    lastEmitted.current = next;
  }, [value, editor]);

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-gray-700">
          {label}
          {required && <span className="ml-1 text-red-500">*</span>}
        </label>
      )}
      <div
        className={cn(
          'overflow-hidden rounded-lg border bg-white transition-colors',
          'focus-within:border-primary-600 focus-within:ring-1 focus-within:ring-primary-600/40',
          error ? 'border-red-400' : 'border-gray-200',
          disabled && 'opacity-60',
          // Placeholder (Tiptap)
          '[&_.is-editor-empty:first-child::before]:pointer-events-none',
          '[&_.is-editor-empty:first-child::before]:float-left',
          '[&_.is-editor-empty:first-child::before]:h-0',
          '[&_.is-editor-empty:first-child::before]:text-gray-400',
          '[&_.is-editor-empty:first-child::before]:content-[attr(data-placeholder)]',
        )}
      >
        {editor && <Toolbar editor={editor} labels={labels} disabled={disabled} />}
        <EditorContent editor={editor} />
      </div>
      {error && (
        <p id={`${inputId}-error`} className="text-xs text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
