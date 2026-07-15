'use client';

import type { ReactNode } from 'react';
import type {
  AboutPageContent,
  ContactPageContent,
  FaqPageContent,
  InfoPageContent,
  LawPageContent,
  LegalPageContent,
} from '@cars/shared/info';
import { Button, Input, Textarea } from '@cars/ui/components';
import { PlusIcon, TrashIcon } from '@cars/ui/icons';
import { t } from '@/shared/utils/t';

interface ContentBodyEditorProps {
  content: InfoPageContent;
  onChange: (content: InfoPageContent) => void;
}

function Panel({
  title,
  hint,
  actions,
  children,
}: {
  title: string;
  hint?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 bg-gray-50 px-4 py-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
          {hint && <p className="mt-0.5 text-xs text-gray-500">{hint}</p>}
        </div>
        {actions}
      </header>
      <div className="space-y-4 p-4">{children}</div>
    </section>
  );
}

function BlockLabel({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <div className="mb-2">
      <p className="text-sm font-medium text-gray-800">{children}</p>
      {hint && <p className="mt-0.5 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}

/** Numbered list of text blocks — always full-width textarea, never chip/tag UI */
function TextBlocksEditor({
  label,
  hint,
  addLabel,
  emptyLabel,
  lines,
  onChange,
  rows = 3,
}: {
  label: string;
  hint?: string;
  addLabel: string;
  emptyLabel: string;
  lines: string[];
  onChange: (lines: string[]) => void;
  rows?: number;
}) {
  return (
    <div className="rounded-lg border border-gray-200 bg-gray-50/60 p-3">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <BlockLabel hint={hint}>{label}</BlockLabel>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          leftIcon={<PlusIcon size={14} />}
          onClick={() => onChange([...lines, ''])}
        >
          {addLabel}
        </Button>
      </div>

      {lines.length === 0 ? (
        <p className="rounded-lg border border-dashed border-gray-200 bg-white px-3 py-4 text-center text-xs text-gray-500">
          {emptyLabel}
        </p>
      ) : (
        <ul className="space-y-3">
          {lines.map((line, i) => (
            <li key={i} className="rounded-lg border border-gray-200 bg-white p-3 shadow-sm">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-gray-100 px-1.5 text-xs font-semibold text-gray-700">
                  {i + 1}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="text-red-600 hover:bg-red-50"
                  leftIcon={<TrashIcon size={14} />}
                  onClick={() => onChange(lines.filter((_, idx) => idx !== i))}
                >
                  {t('admin.content.removeItem')}
                </Button>
              </div>
              <Textarea
                rows={rows}
                value={line}
                placeholder={hint}
                onChange={(e) => {
                  const next = [...lines];
                  next[i] = e.target.value;
                  onChange(next);
                }}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ContentBodyEditor({ content, onChange }: ContentBodyEditorProps) {
  if (content.type === 'faq') {
    const faq = content as FaqPageContent;
    return (
      <div className="space-y-4">
        <p className="text-sm text-gray-600">{t('admin.content.bodyHintFaq')}</p>
        {faq.categories.map((cat, ci) => (
          <Panel
            key={cat.id}
            title={`${t('admin.content.categoryTitle')} ${ci + 1}`}
            hint={t('admin.content.categoryHint')}
            actions={
              <Button
                type="button"
                size="sm"
                variant="secondary"
                leftIcon={<PlusIcon size={14} />}
                onClick={() => {
                  const categories = [...faq.categories];
                  categories[ci] = {
                    ...cat,
                    items: [...cat.items, { id: `q-${Date.now()}`, question: '', answer: '' }],
                  };
                  onChange({ ...faq, categories });
                }}
              >
                {t('admin.content.addQuestion')}
              </Button>
            }
          >
            <Input
              label={t('admin.content.categoryTitle')}
              hint={t('admin.content.categoryTitleHint')}
              value={cat.title}
              onChange={(e) => {
                const categories = [...faq.categories];
                categories[ci] = { ...cat, title: e.target.value };
                onChange({ ...faq, categories });
              }}
            />

            {cat.items.length === 0 ? (
              <p className="rounded-lg border border-dashed border-gray-200 px-3 py-4 text-center text-xs text-gray-500">
                {t('admin.content.emptyQuestions')}
              </p>
            ) : (
              <div className="space-y-3">
                {cat.items.map((item, ii) => (
                  <div key={item.id} className="rounded-lg border border-gray-200 bg-gray-50/50 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                        {t('admin.content.questionN', { n: String(ii + 1) })}
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-red-600"
                        leftIcon={<TrashIcon size={14} />}
                        onClick={() => {
                          const categories = [...faq.categories];
                          categories[ci] = {
                            ...cat,
                            items: cat.items.filter((_, idx) => idx !== ii),
                          };
                          onChange({ ...faq, categories });
                        }}
                      >
                        {t('admin.content.removeItem')}
                      </Button>
                    </div>
                    <Input
                      label={t('admin.content.question')}
                      value={item.question}
                      onChange={(e) => {
                        const categories = [...faq.categories];
                        const items = [...cat.items];
                        items[ii] = { ...item, question: e.target.value };
                        categories[ci] = { ...cat, items };
                        onChange({ ...faq, categories });
                      }}
                    />
                    <Textarea
                      label={t('admin.content.answer')}
                      rows={4}
                      value={item.answer}
                      onChange={(e) => {
                        const categories = [...faq.categories];
                        const items = [...cat.items];
                        items[ii] = { ...item, answer: e.target.value };
                        categories[ci] = { ...cat, items };
                        onChange({ ...faq, categories });
                      }}
                    />
                  </div>
                ))}
              </div>
            )}
          </Panel>
        ))}
      </div>
    );
  }

  if (content.type === 'legal') {
    const legal = content as LegalPageContent;
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-gray-600">{t('admin.content.bodyHintLegal')}</p>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            leftIcon={<PlusIcon size={14} />}
            onClick={() => {
              onChange({
                ...legal,
                sections: [
                  ...legal.sections,
                  { id: `s-${Date.now()}`, title: '', paragraphs: [''], bullets: [] },
                ],
              });
            }}
          >
            {t('admin.content.addSection')}
          </Button>
        </div>

        {legal.sections.map((section, si) => (
          <Panel
            key={section.id}
            title={`${t('admin.content.sectionN', { n: String(si + 1) })}`}
            hint={section.title || t('admin.content.sectionUntitled')}
            actions={
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="text-red-600"
                leftIcon={<TrashIcon size={14} />}
                onClick={() =>
                  onChange({
                    ...legal,
                    sections: legal.sections.filter((_, idx) => idx !== si),
                  })
                }
              >
                {t('admin.content.removeSection')}
              </Button>
            }
          >
            <Input
              label={t('admin.content.sectionTitle')}
              hint={t('admin.content.sectionTitleHint')}
              value={section.title}
              onChange={(e) => {
                const sections = [...legal.sections];
                sections[si] = { ...section, title: e.target.value };
                onChange({ ...legal, sections });
              }}
            />

            <TextBlocksEditor
              label={t('admin.content.paragraphs')}
              hint={t('admin.content.paragraphsHint')}
              addLabel={t('admin.content.addParagraph')}
              emptyLabel={t('admin.content.emptyParagraphs')}
              lines={section.paragraphs}
              rows={4}
              onChange={(paragraphs) => {
                const sections = [...legal.sections];
                sections[si] = { ...section, paragraphs };
                onChange({ ...legal, sections });
              }}
            />

            <TextBlocksEditor
              label={t('admin.content.bullets')}
              hint={t('admin.content.bulletsHint')}
              addLabel={t('admin.content.addBullet')}
              emptyLabel={t('admin.content.emptyBullets')}
              lines={section.bullets ?? []}
              rows={2}
              onChange={(bullets) => {
                const sections = [...legal.sections];
                sections[si] = { ...section, bullets };
                onChange({ ...legal, sections });
              }}
            />
          </Panel>
        ))}
      </div>
    );
  }

  if (content.type === 'about') {
    const about = content as AboutPageContent;
    return (
      <div className="space-y-4">
        <Panel title={t('admin.content.missionBlock')} hint={t('admin.content.missionBlockHint')}>
          <Input
            label={t('admin.content.missionTitle')}
            value={about.mission.title}
            onChange={(e) => onChange({ ...about, mission: { ...about.mission, title: e.target.value } })}
          />
          <TextBlocksEditor
            label={t('admin.content.missionParagraphs')}
            hint={t('admin.content.paragraphsHint')}
            addLabel={t('admin.content.addParagraph')}
            emptyLabel={t('admin.content.emptyParagraphs')}
            lines={about.mission.paragraphs}
            rows={4}
            onChange={(paragraphs) => onChange({ ...about, mission: { ...about.mission, paragraphs } })}
          />
        </Panel>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-medium text-gray-800">{t('admin.content.valuesBlock')}</p>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            leftIcon={<PlusIcon size={14} />}
            onClick={() =>
              onChange({
                ...about,
                values: [...about.values, { title: '', description: '' }],
              })
            }
          >
            {t('admin.content.addValue')}
          </Button>
        </div>

        {about.values.map((v, vi) => (
          <Panel
            key={vi}
            title={`${t('admin.content.valueN', { n: String(vi + 1) })}`}
            hint={v.title || t('admin.content.sectionUntitled')}
            actions={
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="text-red-600"
                leftIcon={<TrashIcon size={14} />}
                onClick={() =>
                  onChange({
                    ...about,
                    values: about.values.filter((_, idx) => idx !== vi),
                  })
                }
              >
                {t('admin.content.removeItem')}
              </Button>
            }
          >
            <Input
              label={t('admin.content.valueTitle')}
              value={v.title}
              onChange={(e) => {
                const values = [...about.values];
                values[vi] = { ...v, title: e.target.value };
                onChange({ ...about, values });
              }}
            />
            <Textarea
              label={t('admin.content.valueDescription')}
              rows={3}
              value={v.description}
              onChange={(e) => {
                const values = [...about.values];
                values[vi] = { ...v, description: e.target.value };
                onChange({ ...about, values });
              }}
            />
          </Panel>
        ))}
      </div>
    );
  }

  if (content.type === 'contact') {
    const contact = content as ContactPageContent;
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-gray-600">{t('admin.content.bodyHintContact')}</p>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            leftIcon={<PlusIcon size={14} />}
            onClick={() =>
              onChange({
                ...contact,
                channels: [
                  ...contact.channels,
                  { id: `ch-${Date.now()}`, label: '', value: '', href: undefined },
                ],
              })
            }
          >
            {t('admin.content.addChannel')}
          </Button>
        </div>

        {contact.channels.map((ch, ci) => (
          <Panel
            key={ch.id}
            title={`${t('admin.content.channelN', { n: String(ci + 1) })}`}
            hint={ch.label || t('admin.content.sectionUntitled')}
            actions={
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="text-red-600"
                leftIcon={<TrashIcon size={14} />}
                onClick={() =>
                  onChange({
                    ...contact,
                    channels: contact.channels.filter((_, idx) => idx !== ci),
                  })
                }
              >
                {t('admin.content.removeItem')}
              </Button>
            }
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label={t('admin.content.channelLabel')}
                hint={t('admin.content.channelLabelHint')}
                value={ch.label}
                onChange={(e) => {
                  const channels = [...contact.channels];
                  channels[ci] = { ...ch, label: e.target.value };
                  onChange({ ...contact, channels });
                }}
              />
              <Input
                label={t('admin.content.channelValue')}
                hint={t('admin.content.channelValueHint')}
                value={ch.value}
                onChange={(e) => {
                  const channels = [...contact.channels];
                  channels[ci] = { ...ch, value: e.target.value };
                  onChange({ ...contact, channels });
                }}
              />
            </div>
            <Input
              label={t('admin.content.channelHref')}
              hint={t('admin.content.channelHrefHint')}
              value={ch.href ?? ''}
              onChange={(e) => {
                const channels = [...contact.channels];
                channels[ci] = { ...ch, href: e.target.value || undefined };
                onChange({ ...contact, channels });
              }}
            />
          </Panel>
        ))}

        <Panel title={t('admin.content.responseNote')} hint={t('admin.content.responseNoteHint')}>
          <Textarea
            rows={3}
            value={contact.responseNote}
            onChange={(e) => onChange({ ...contact, responseNote: e.target.value })}
          />
        </Panel>
      </div>
    );
  }

  if (content.type === 'law') {
    const law = content as LawPageContent;
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-gray-600">{t('admin.content.bodyHintLaw')}</p>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            leftIcon={<PlusIcon size={14} />}
            onClick={() =>
              onChange({
                ...law,
                links: [...law.links, { label: '', href: '' }],
              })
            }
          >
            {t('admin.content.addLink')}
          </Button>
        </div>

        {law.links.map((link, li) => (
          <Panel
            key={li}
            title={`${t('admin.content.linkN', { n: String(li + 1) })}`}
            hint={link.label || t('admin.content.sectionUntitled')}
            actions={
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="text-red-600"
                leftIcon={<TrashIcon size={14} />}
                onClick={() =>
                  onChange({
                    ...law,
                    links: law.links.filter((_, idx) => idx !== li),
                  })
                }
              >
                {t('admin.content.removeItem')}
              </Button>
            }
          >
            <Input
              label={t('admin.content.linkLabel')}
              value={link.label}
              onChange={(e) => {
                const links = [...law.links];
                links[li] = { ...link, label: e.target.value };
                onChange({ ...law, links });
              }}
            />
            <Input
              label={t('admin.content.linkUrl')}
              hint={t('admin.content.linkUrlHint')}
              value={link.href}
              onChange={(e) => {
                const links = [...law.links];
                links[li] = { ...link, href: e.target.value };
                onChange({ ...law, links });
              }}
            />
          </Panel>
        ))}
      </div>
    );
  }

  return (
    <p className="rounded-lg border border-dashed border-gray-200 px-4 py-8 text-center text-sm text-gray-500">
      {t('admin.content.unsupportedType')}
    </p>
  );
}
