'use client';

import type {
  AboutPageContent,
  ContactPageContent,
  FaqPageContent,
  InfoPageContent,
  LawPageContent,
  LegalPageContent,
} from '@cars/shared/info';
import { Button, Input } from '@cars/ui/components';
import { PlusIcon, TrashIcon } from '@cars/ui/icons';
import { t } from '@/shared/utils/t';

interface ContentBodyEditorProps {
  content: InfoPageContent;
  onChange: (content: InfoPageContent) => void;
}

function Field({
  label,
  value,
  onChange,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-gray-500">{label}</span>
      {multiline ? (
        <textarea
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
          rows={3}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <Input value={value} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  );
}

function LinesEditor({
  label,
  lines,
  onChange,
}: {
  label: string;
  lines: string[];
  onChange: (lines: string[]) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-gray-500">{label}</span>
        <Button size="sm" variant="ghost" onClick={() => onChange([...lines, ''])}>
          <PlusIcon size={14} />
        </Button>
      </div>
      {lines.map((line, i) => (
        <div key={i} className="flex gap-2">
          <Input
            className="flex-1"
            value={line}
            onChange={(e) => {
              const next = [...lines];
              next[i] = e.target.value;
              onChange(next);
            }}
          />
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onChange(lines.filter((_, idx) => idx !== i))}
          >
            <TrashIcon size={14} />
          </Button>
        </div>
      ))}
    </div>
  );
}

export function ContentBodyEditor({ content, onChange }: ContentBodyEditorProps) {
  if (content.type === 'faq') {
    const faq = content as FaqPageContent;
    return (
      <div className="space-y-4">
        {faq.categories.map((cat, ci) => (
          <div key={cat.id} className="rounded-lg border border-gray-200 p-4 space-y-3">
            <Field
              label={t('admin.content.categoryTitle')}
              value={cat.title}
              onChange={(title) => {
                const categories = [...faq.categories];
                categories[ci] = { ...cat, title };
                onChange({ ...faq, categories });
              }}
            />
            {cat.items.map((item, ii) => (
              <div key={item.id} className="rounded border border-gray-100 p-3 space-y-2">
                <Field
                  label={t('admin.content.question')}
                  value={item.question}
                  onChange={(question) => {
                    const categories = [...faq.categories];
                    const items = [...cat.items];
                    items[ii] = { ...item, question };
                    categories[ci] = { ...cat, items };
                    onChange({ ...faq, categories });
                  }}
                />
                <Field
                  label={t('admin.content.answer')}
                  value={item.answer}
                  multiline
                  onChange={(answer) => {
                    const categories = [...faq.categories];
                    const items = [...cat.items];
                    items[ii] = { ...item, answer };
                    categories[ci] = { ...cat, items };
                    onChange({ ...faq, categories });
                  }}
                />
              </div>
            ))}
            <Button
              size="sm"
              variant="secondary"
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
          </div>
        ))}
      </div>
    );
  }

  if (content.type === 'legal') {
    const legal = content as LegalPageContent;
    return (
      <div className="space-y-4">
        {legal.sections.map((section, si) => (
          <div key={section.id} className="rounded-lg border border-gray-200 p-4 space-y-3">
            <Field
              label={t('admin.content.sectionTitle')}
              value={section.title}
              onChange={(title) => {
                const sections = [...legal.sections];
                sections[si] = { ...section, title };
                onChange({ ...legal, sections });
              }}
            />
            <LinesEditor
              label={t('admin.content.paragraphs')}
              lines={section.paragraphs}
              onChange={(paragraphs) => {
                const sections = [...legal.sections];
                sections[si] = { ...section, paragraphs };
                onChange({ ...legal, sections });
              }}
            />
            {section.bullets && (
              <LinesEditor
                label={t('admin.content.bullets')}
                lines={section.bullets}
                onChange={(bullets) => {
                  const sections = [...legal.sections];
                  sections[si] = { ...section, bullets };
                  onChange({ ...legal, sections });
                }}
              />
            )}
          </div>
        ))}
      </div>
    );
  }

  if (content.type === 'about') {
    const about = content as AboutPageContent;
    return (
      <div className="space-y-4">
        <Field
          label={t('admin.content.missionTitle')}
          value={about.mission.title}
          onChange={(title) => onChange({ ...about, mission: { ...about.mission, title } })}
        />
        <LinesEditor
          label={t('admin.content.missionParagraphs')}
          lines={about.mission.paragraphs}
          onChange={(paragraphs) => onChange({ ...about, mission: { ...about.mission, paragraphs } })}
        />
        {about.values.map((v, vi) => (
          <div key={vi} className="rounded-lg border border-gray-200 p-4 space-y-2">
            <Field
              label={t('admin.content.valueTitle')}
              value={v.title}
              onChange={(title) => {
                const values = [...about.values];
                values[vi] = { ...v, title };
                onChange({ ...about, values });
              }}
            />
            <Field
              label={t('admin.content.valueDescription')}
              value={v.description}
              multiline
              onChange={(description) => {
                const values = [...about.values];
                values[vi] = { ...v, description };
                onChange({ ...about, values });
              }}
            />
          </div>
        ))}
      </div>
    );
  }

  if (content.type === 'contact') {
    const contact = content as ContactPageContent;
    return (
      <div className="space-y-4">
        {contact.channels.map((ch, ci) => (
          <div key={ch.id} className="rounded-lg border border-gray-200 p-4 grid gap-2 sm:grid-cols-2">
            <Field label={t('admin.content.channelLabel')} value={ch.label} onChange={(label) => {
              const channels = [...contact.channels];
              channels[ci] = { ...ch, label };
              onChange({ ...contact, channels });
            }} />
            <Field label={t('admin.content.channelValue')} value={ch.value} onChange={(value) => {
              const channels = [...contact.channels];
              channels[ci] = { ...ch, value };
              onChange({ ...contact, channels });
            }} />
            <Field label="href" value={ch.href ?? ''} onChange={(href) => {
              const channels = [...contact.channels];
              channels[ci] = { ...ch, href: href || undefined };
              onChange({ ...contact, channels });
            }} />
          </div>
        ))}
        <Field
          label={t('admin.content.responseNote')}
          value={contact.responseNote}
          multiline
          onChange={(responseNote) => onChange({ ...contact, responseNote })}
        />
      </div>
    );
  }

  if (content.type === 'law') {
    const law = content as LawPageContent;
    return (
      <div className="space-y-4">
        {law.links.map((link, li) => (
          <div key={li} className="rounded-lg border border-gray-200 p-4 space-y-2">
            <Field label={t('admin.content.linkLabel')} value={link.label} onChange={(label) => {
              const links = [...law.links];
              links[li] = { ...link, label };
              onChange({ ...law, links });
            }} />
            <Field label="URL" value={link.href} onChange={(href) => {
              const links = [...law.links];
              links[li] = { ...link, href };
              onChange({ ...law, links });
            }} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <p className="text-sm text-gray-500">{t('admin.content.unsupportedType')}</p>
  );
}
