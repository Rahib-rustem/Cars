import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { ListingFormTestEnv } from '../test/ListingFormTestEnv';
import { ListingDescriptionField } from './ListingDescriptionField';
import { EMPTY_FORM, LISTING_DESCRIPTION_MAX, validateStep2, type ListingFormState } from './listingFormSchema';

// the editor itself (tiptap) is not under test — only the counter and the limit around it
vi.mock('@cars/ui/rich-text-editor', async () => ({
  ...(await vi.importActual<typeof import('@cars/ui/rich-text-editor')>('@cars/ui/rich-text-editor')),
  RichTextEditor: () => <div />,
}));

const TOO_LONG = 'Təsvir çox uzundur: ən çox 4000 simvol (format daxil). Mətni qısaldın.';

function renderField(value: string) {
  render(
    <ListingFormTestEnv dictionary={az}>
      <ListingDescriptionField value={value} onChange={() => {}} />
    </ListingFormTestEnv>,
  );
}

/** FLOW §9 #7 (fixed 2026-11-28): the server refuses > 4000 characters (HTML included) — the form says so first. */
describe('ListingDescriptionField — the 4000-character limit', () => {
  it('counts the HTML the server counts, quietly while under the limit', () => {
    renderField('<p>Təmiz maşın</p>');
    expect(screen.getByTestId('listing-description-counter')).toHaveTextContent('18 / 4000 simvol (format daxil)');
    expect(screen.queryByText(TOO_LONG)).toBeNull();
  });

  it('exactly 4000 is still fine', () => {
    renderField('a'.repeat(LISTING_DESCRIPTION_MAX));
    expect(screen.queryByText(TOO_LONG)).toBeNull();
  });

  it('one character over: the counter turns red and the reason is named', () => {
    renderField('a'.repeat(LISTING_DESCRIPTION_MAX + 1));
    expect(screen.getByTestId('listing-description-counter')).toHaveClass('text-red-600');
    expect(screen.getByRole('alert')).toHaveTextContent(TOO_LONG);
  });
});

describe('validateStep2 — description', () => {
  const ready: ListingFormState = {
    ...EMPTY_FORM, price: '25000', mileage: '12000', location: 'Bakı', contactName: 'Rahib', contactPhone: '+994501112233',
  };

  it('blocks publish over the limit only', () => {
    expect(validateStep2({ ...ready, description: 'a'.repeat(LISTING_DESCRIPTION_MAX) })).not.toContain('description');
    expect(validateStep2({ ...ready, description: 'a'.repeat(LISTING_DESCRIPTION_MAX + 1) })).toContain('description');
  });
});
