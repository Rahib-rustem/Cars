'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { Alert, Button, cn } from '@/design-system';
import { CheckCircleIcon, DownloadIcon, UploadIcon, XCircleIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { getApiErrorMessage } from '@cars/shared/errors';
import type { ImportCommitResult, ImportPreview } from '@cars/types';
import { dashboardApi } from '../services/dashboardApi';
import { errorRowsCsv, importErrorText } from '../utils/importErrors';
import { saveBlob } from '../utils/saveBlob';

type Phase = 'pick' | 'checking' | 'preview' | 'creating' | 'done';

/** /dashboard/import — template → file → row-by-row check → drafts. */
export function ImportListingsView() {
  const { t } = useI18n();
  const T = t as (key: string, params?: Record<string, string>) => string;
  const input = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState<Phase>('pick');
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [result, setResult] = useState<ImportCommitResult | null>(null);

  async function downloadTemplate(format: 'xlsx' | 'csv') {
    setError('');
    try {
      saveBlob(await dashboardApi.downloadImportTemplate(format), `avtoline-elanlar.${format}`);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  async function check(file: File | undefined) {
    if (!file) return;
    setError('');
    setPhase('checking');
    try {
      setPreview(await dashboardApi.previewImport(file));
      setPhase('preview');
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, t('common.error'), t));
      setPhase('pick');
    } finally {
      if (input.current) input.current.value = '';
    }
  }

  async function create() {
    if (!preview?.previewToken) return;
    setError('');
    setPhase('creating');
    try {
      setResult(await dashboardApi.commitImport(preview.previewToken));
      setPhase('done');
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, t('common.error'), t));
      setPhase('preview');
    }
  }

  function reset() {
    setPreview(null);
    setResult(null);
    setError('');
    setPhase('pick');
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('dash.import.title')}</h1>
        <p className="mt-1 max-w-2xl text-sm text-gray-500">{t('dash.import.intro')}</p>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {(phase === 'pick' || phase === 'checking') && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-xl border border-gray-100 bg-white p-5 shadow-card">
            <h2 className="font-semibold text-gray-900">{t('dash.import.step1')}</h2>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button variant="secondary" leftIcon={<DownloadIcon size={16} />} onClick={() => downloadTemplate('xlsx')}>
                {t('dash.import.templateXlsx')}
              </Button>
              <Button variant="secondary" leftIcon={<DownloadIcon size={16} />} onClick={() => downloadTemplate('csv')}>
                {t('dash.import.templateCsv')}
              </Button>
            </div>
          </section>
          <section className="rounded-xl border border-gray-100 bg-white p-5 shadow-card">
            <h2 className="font-semibold text-gray-900">{t('dash.import.step2')}</h2>
            <label
              data-testid="import-dropzone"
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); check(e.dataTransfer.files[0]); }}
              className={cn(
                'mt-4 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors focus-within:ring-2 focus-within:ring-primary-600',
                dragging ? 'border-primary-500 bg-primary-50' : 'border-gray-200 hover:border-primary-300',
              )}
            >
              <UploadIcon size={24} className="text-gray-400" />
              <span className="text-sm font-medium text-gray-700">
                {phase === 'checking' ? t('dash.import.checking') : t('dash.import.choose')}
              </span>
              <span className="text-xs text-gray-400">{t('dash.import.fileHint')}</span>
              <input
                ref={input}
                type="file"
                accept=".xlsx,.csv"
                className="sr-only"
                disabled={phase === 'checking'}
                aria-label={t('dash.import.choose')}
                onChange={(e) => check(e.target.files?.[0])}
              />
            </label>
          </section>
        </div>
      )}

      {(phase === 'preview' || phase === 'creating') && preview && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-gray-900">{t('dash.import.step3')}</h2>
              <p className="mt-0.5 text-sm text-gray-600" data-testid="import-summary">
                {T('dash.import.summary', { ok: String(preview.okCount), errors: String(preview.errorCount) })}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {preview.errorCount > 0 && (
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<DownloadIcon size={15} />}
                  onClick={() => saveBlob(new Blob([errorRowsCsv(preview, T)], { type: 'text/csv;charset=utf-8' }), 'xetalar.csv')}
                >
                  {t('dash.import.downloadErrors')}
                </Button>
              )}
              <Button variant="secondary" size="sm" onClick={reset}>{t('dash.import.another')}</Button>
              {preview.previewToken && (
                <Button size="sm" onClick={create} isLoading={phase === 'creating'}>
                  {T('dash.import.create', { count: String(preview.okCount) })}
                </Button>
              )}
            </div>
          </div>
          {!preview.previewToken && <Alert variant="warning">{t('dash.import.noUsable')}</Alert>}
          <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white shadow-card">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="w-20 px-4 py-2 font-medium">{t('dash.import.row')}</th>
                  <th className="px-4 py-2 font-medium">{t('dash.import.result')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {preview.rows.map((r) => (
                  <tr key={r.row} data-testid={`import-row-${r.row}`} className={r.ok ? undefined : 'bg-red-50/40'}>
                    <td className="px-4 py-2 align-top tabular-nums text-gray-500">{r.row}</td>
                    <td className="px-4 py-2">
                      {r.ok ? (
                        <span className="inline-flex items-center gap-1.5 text-gray-900">
                          <CheckCircleIcon size={15} className="text-green-600" aria-hidden />{r.summary}
                        </span>
                      ) : (
                        <ul className="space-y-0.5">
                          {(r.errors ?? []).map((e, i) => (
                            <li key={i} className="flex items-start gap-1.5 text-red-700">
                              <XCircleIcon size={15} className="mt-0.5 shrink-0" aria-hidden />
                              <span>{importErrorText(e, T)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {phase === 'done' && result && (
        <section className="space-y-4">
          <Alert variant="success">{T('dash.import.created', { count: String(result.createdCount) })}</Alert>
          {result.failedCount > 0 && (
            <Alert variant="warning">
              <p>{T('dash.import.createdWithFailures', { failed: String(result.failedCount) })}</p>
              <ul className="mt-1 list-disc pl-5">
                {result.rows.filter((r) => !r.carId).map((r) => (
                  <li key={r.row}>{t('dash.import.row')} {r.row}: {getApiErrorMessage({ response: { data: { code: r.errorCode } } }, r.errorCode ?? '', t)}</li>
                ))}
              </ul>
            </Alert>
          )}
          <div className="flex flex-wrap gap-3">
            <Link href="/dashboard/listings?status=DRAFT">
              <Button>{t('dash.import.goDrafts')}</Button>
            </Link>
            <Button variant="secondary" onClick={reset}>{t('dash.import.another')}</Button>
          </div>
        </section>
      )}
    </div>
  );
}
