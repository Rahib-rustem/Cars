import type { RichTextEditorLabels } from '@cars/ui/rich-text-editor';
import { t } from '@/shared/utils/t';

export function getRichTextEditorLabels(): RichTextEditorLabels {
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
