import type { RichTextEditorLabels } from '@cars/ui/rich-text-editor';
import type { TranslationKey } from '@cars/shared/i18n';

type Translate = (key: TranslationKey, replacements?: Record<string, string>) => string;

/** Build injectable RichTextEditor labels from i18n `t`. */
export function getRichTextEditorLabels(t: Translate): RichTextEditorLabels {
  return {
    bold: t('editor.bold'),
    italic: t('editor.italic'),
    underline: t('editor.underline'),
    heading2: t('editor.heading2'),
    heading3: t('editor.heading3'),
    bulletList: t('editor.bulletList'),
    orderedList: t('editor.orderedList'),
    link: t('editor.link'),
    linkPlaceholder: t('editor.linkPlaceholder'),
    addLink: t('editor.addLink'),
    textColor: t('editor.textColor'),
    emoji: t('editor.emoji'),
    icon: t('editor.icon'),
    placeholder: t('editor.placeholder'),
  };
}
