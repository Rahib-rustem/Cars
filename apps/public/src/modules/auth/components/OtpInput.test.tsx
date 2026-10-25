import { fireEvent, render } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { OtpInput } from './OtpInput';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/login',
}));

/** The six-box code field (CASES.md AUTH-WEB-05x): paste, typing, backspace, arrows, a11y. */
function Harness({ initial = '' }: { initial?: string }) {
  const [value, setValue] = useState(initial);
  return (
    <I18nProvider initialDictionary={az}>
      <OtpInput value={value} onChange={setValue} />
      <output data-testid="value">{value}</output>
    </I18nProvider>
  );
}

function boxes(): HTMLInputElement[] {
  return Array.from(document.querySelectorAll('input')) as HTMLInputElement[];
}

describe('OtpInput', () => {
  it('six numeric boxes', () => {
    render(<Harness />);
    expect(boxes()).toHaveLength(6);
    boxes().forEach((b) => expect(b).toHaveAttribute('inputmode', 'numeric'));
  });

  it('typing a digit fills the box and moves focus to the next one; letters are dropped', () => {
    const { getByTestId } = render(<Harness />);
    boxes()[0].focus();
    fireEvent.change(boxes()[0], { target: { value: '7' } });
    expect(getByTestId('value').textContent).toBe('7');
    expect(document.activeElement).toBe(boxes()[1]);
    fireEvent.change(boxes()[1], { target: { value: 'x' } });
    expect(getByTestId('value').textContent).toBe('7');
  });

  it('paste keeps only digits, caps at six, focuses the last filled box', () => {
    const { getByTestId } = render(<Harness />);
    fireEvent.paste(boxes()[2], { clipboardData: { getData: () => 'Kod: 98-76-54-32' } });
    expect(getByTestId('value').textContent).toBe('987654');
    expect(document.activeElement).toBe(boxes()[5]);
  });

  it('backspace on an empty box clears the previous one and moves back; arrows move', () => {
    const { getByTestId } = render(<Harness initial="12" />);
    boxes()[2].focus();
    fireEvent.keyDown(boxes()[2], { key: 'Backspace' });
    expect(getByTestId('value').textContent).toBe('1');
    expect(document.activeElement).toBe(boxes()[1]);
    fireEvent.keyDown(boxes()[1], { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(boxes()[0]);
    fireEvent.keyDown(boxes()[0], { key: 'ArrowRight' });
    expect(document.activeElement).toBe(boxes()[1]);
  });

  it('disabled disables every box', () => {
    render(
      <I18nProvider initialDictionary={az}>
        <OtpInput value="" onChange={() => {}} disabled />
      </I18nProvider>,
    );
    boxes().forEach((b) => expect(b).toBeDisabled());
  });

  /** 🐞 AUTH-WEB-054 (parity): the app's code field has AutofillHints.oneTimeCode, the web boxes
   * have no autocomplete="one-time-code", so phone browsers never offer the code from the SMS. */
  it('suggests the SMS one-time code to the browser (🐞 AUTH-WEB-054)', () => {
    render(<Harness />);
    expect(boxes()[0]).toHaveAttribute('autocomplete', 'one-time-code');
  });

  /** 🐞 AUTH-WEB-053: the boxes have no label / aria-label — a screen reader announces six
   * unnamed "edit text" fields. */
  it('every box has an accessible name (🐞 AUTH-WEB-053)', () => {
    render(<Harness />);
    boxes().forEach((b) => {
      const named = b.getAttribute('aria-label') || b.getAttribute('aria-labelledby') || b.labels?.length;
      expect(named).toBeTruthy();
    });
    expect(boxes()[0]).toHaveAttribute('aria-label', 'Kod rəqəmi 1 / 6');
  });
});
