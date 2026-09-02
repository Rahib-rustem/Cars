import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ImporterApplication } from '@cars/types';
import { ImporterApplicationSummary } from './ImporterApplicationSummary';

function application(overrides: Partial<ImporterApplication> = {}): ImporterApplication {
  return {
    id: 1,
    dealerId: null,
    companyName: 'Test Salon MMC',
    taxId: '1234567890',
    businessRegNo: null,
    city: null,
    address: null,
    website: null,
    contactPersonName: 'Rauf Test',
    notes: 'Bakıda avtomobil satışı.',
    businessType: 'SHOWROOM',
    makes: [],
    officialRequested: false,
    documents: [],
    status: 'PENDING',
    reviewNote: null,
    reviewedAt: null,
    createdAt: '2026-08-28T10:00:00Z',
    applicantName: 'Rauf Test',
    applicantPhone: '+994501112233',
    applicantEmail: 'rauf@example.com',
    whatsapp: '+994501112233',
    ...overrides,
  };
}

describe('ImporterApplicationSummary', () => {
  it('shows the official-dealer badge and make list only when requested', () => {
    const { rerender } = render(<ImporterApplicationSummary detail={application()} />);

    expect(screen.getByText('Fiziki salon')).toBeInTheDocument();
    expect(screen.queryByText('İdxalçı')).not.toBeInTheDocument();
    expect(screen.queryByText('Rəsmi diler')).not.toBeInTheDocument();
    expect(screen.queryByText('Rəsmi təmsil etdiyi markalar')).not.toBeInTheDocument();

    rerender(
      <ImporterApplicationSummary
        detail={application({ officialRequested: true, makes: ['Changan', 'BYD'] })}
      />,
    );

    expect(screen.getByText('Rəsmi diler')).toBeInTheDocument();
    expect(screen.getByText('Rəsmi təmsil etdiyi markalar')).toBeInTheDocument();
    expect(screen.getByText('Changan, BYD')).toBeInTheDocument();
  });

  it('shows no-salon activity for a dealer without a physical showroom', () => {
    render(
      <ImporterApplicationSummary
        detail={application({ operatesSalon: false, businessType: 'SHOWROOM' })}
      />,
    );

    expect(screen.getByText('Fiziki salon yoxdur')).toBeInTheDocument();
    expect(screen.queryByText('İdxalçı')).not.toBeInTheDocument();
  });

  it('shows the WhatsApp number in the contact section', () => {
    render(
      <ImporterApplicationSummary
        detail={application({ whatsapp: '+994551234567' })}
      />,
    );

    expect(screen.getByText('WhatsApp nömrəsi')).toBeInTheDocument();
    expect(screen.getByText('+994551234567')).toBeInTheDocument();
  });
});
