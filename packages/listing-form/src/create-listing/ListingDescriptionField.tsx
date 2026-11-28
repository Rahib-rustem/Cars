'use client';

import { RichTextEditor, getRichTextEditorLabels } from '@cars/ui/rich-text-editor';
import { cn } from '@cars/ui';
import { useListingFormI18n } from '../env/ListingFormEnv';
import { LISTING_DESCRIPTION_MAX } from './listingFormSchema';

interface Props {
  /** The editor's HTML — what the server counts against `@Size(max = 4000)`. */
  value: string;
  onChange: (description: string) => void;
}

/**
 * The listing description editor with its length counter. The server refuses a description over
 * {@link LISTING_DESCRIPTION_MAX} characters, formatting included (`CreateCarRequest`); before
 * 2026-11-28 the form had no limit and the refusal did not name the field (FLOW §9 #7).
 *
 * @param props.value - The description HTML.
 * @param props.onChange - Called with the new HTML on every edit.
 * @returns The editor, a `count / 4000` counter and, while over the limit, the error (the same
 *   check `validateStep2` blocks publish with — key `description`).
 *
 * @example
 * <ListingDescriptionField value={form.description} onChange={(description) => patch({ description })} />
 */
export function ListingDescriptionField({ value, onChange }: Props) {
  const { t } = useListingFormI18n();
  const over = value.length > LISTING_DESCRIPTION_MAX;
  const max = String(LISTING_DESCRIPTION_MAX);

  return (
    <div>
      <RichTextEditor
        placeholder={t('car.description.placeholder')}
        value={value}
        onChange={onChange}
        labels={getRichTextEditorLabels(t)}
        minHeight={140}
      />
      <p
        data-testid="listing-description-counter"
        className={cn('mt-1.5 text-right text-xs tabular-nums', over ? 'text-red-600' : 'text-gray-400')}
      >
        {t('listing.description.counter', { count: String(value.length), max })}
      </p>
      {over && (
        <p role="alert" className="mt-1 text-sm text-red-600">
          {t('listing.validation.description', { max })}
        </p>
      )}
    </div>
  );
}
