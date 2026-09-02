import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { InquiryMessage } from '@cars/types';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { InquiryChatThread } from './InquiryChatThread';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
}));

function renderThread(messages: InquiryMessage[]) {
  return render(
    <I18nProvider initialDictionary={az}>
      <div data-chat-scroll>
        <InquiryChatThread messages={messages} viewer="BUYER" />
      </div>
    </I18nProvider>,
  );
}

describe('InquiryChatThread', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-08-12T12:00:00+04:00'));
  });

  it('shows the empty state when the conversation has no messages', () => {
    renderThread([]);
    expect(screen.getByText(az['inquiry.emptyChat'])).toBeInTheDocument();
    expect(screen.queryByRole('log')).not.toBeInTheDocument();
  });

  it('groups same-day messages under one day label and marks the chat as a live log', () => {
    renderThread([
      { id: 1, sender: 'BUYER', body: 'Salam', createdAt: '2026-08-12T09:10:00+04:00' },
      { id: 2, sender: 'SELLER', body: 'Salam, buyurun', createdAt: '2026-08-12T09:12:00+04:00' },
    ]);

    expect(screen.getByRole('log', { name: az['inquiry.chat'] })).toHaveAttribute(
      'aria-live',
      'polite',
    );
    expect(screen.getAllByText(az['inquiry.day.today'])).toHaveLength(1);
    expect(screen.getByText('Salam')).toBeInTheDocument();
    expect(screen.getByText('Salam, buyurun')).toBeInTheDocument();
  });

  it('renders a long thread without dropping the latest message', () => {
    const messages: InquiryMessage[] = Array.from({ length: 24 }, (_, i) => ({
      id: i + 1,
      sender: i % 2 === 0 ? 'BUYER' : 'SELLER',
      body: `Mesaj ${i + 1}`,
      createdAt: `2026-08-12T09:${String(i).padStart(2, '0')}:00+04:00`,
    }));
    renderThread(messages);

    expect(screen.getByText('Mesaj 1')).toBeInTheDocument();
    expect(screen.getByText('Mesaj 24')).toBeInTheDocument();
    expect(screen.getByRole('log', { name: az['inquiry.chat'] }).querySelectorAll('p')).toHaveLength(24);
  });

  it('renders message timestamps with machine-readable dateTime values', () => {
    const createdAt = '2026-08-11T18:45:00+04:00';
    renderThread([{ id: 3, sender: 'SELLER', body: 'Avtomobil satılıb', createdAt }]);

    expect(screen.getByText(az['inquiry.day.yesterday'])).toBeInTheDocument();
    expect(screen.getByText('Avtomobil satılıb').parentElement?.querySelector('time')).toHaveAttribute(
      'datetime',
      createdAt,
    );
  });
});
