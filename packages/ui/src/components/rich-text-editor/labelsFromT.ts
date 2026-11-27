import type { TranslationKey } from '@cars/shared/i18n';
import type { RichTextEditorLabels } from './RichTextEditor';

type Translate = (key: TranslationKey, replacements?: Record<string, string>) => string;

/**
 * Builds the editor's toolbar labels from an app's translate function. Moved from
 * apps/public/src/shared/utils/richTextEditorLabels.ts (2026-11-25) so the shared listing form can
 * use it; same keys, same output.
 *
 * @param t - The app's translate function.
 * @returns Every label `RichTextEditor` shows.
 *
 * @example
 * <RichTextEditor labels={getRichTextEditorLabels(t)} value={html} onChange={setHtml} />
 */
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
