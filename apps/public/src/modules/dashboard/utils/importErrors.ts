import type { ImportPreview, ImportRowError } from '@cars/types';

type T = (key: string, params?: Record<string, string>) => string;

/** One row error in the dealer's language, with the catalog's closest name when there is one. */
export function importErrorText(error: ImportRowError, t: T): string {
  const key = `dash.import.err.${error.code.replace(/^import\./, '')}`;
  const params = { column: error.column ?? '', value: error.value ?? '', code: error.code };
  const text = t(key, params);
  const base = text === key ? t('dash.import.err.unknown', params) : text;
  return error.suggestion ? `${base} — ${t('dash.import.suggestion', { name: error.suggestion })}` : base;
}

/** "row;error" CSV of the rows that failed, so the dealer can fix them in the original file. */
export function errorRowsCsv(preview: ImportPreview, t: T): string {
  const cell = (v: string) => (/[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const lines = preview.rows
    .filter((r) => !r.ok)
    .map((r) => `${r.row};${cell((r.errors ?? []).map((e) => importErrorText(e, t)).join(' | '))}`);
  return `﻿${t('dash.import.row')};${t('dash.import.result')}\r\n${lines.join('\r\n')}\r\n`;
}
