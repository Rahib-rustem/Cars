import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { BusinessApplication } from '@cars/types';
import { BusinessApplicationSummary } from './BusinessApplicationSummary';

function application(overrides: Partial<BusinessApplication> = {}): BusinessApplication {
  return {
    id: 1,
    dealerId: null,
    companyName: 'Test Salon MMC',
    taxId: '1234567890',
    businessRegNo: null,
    city: null,
    address: null,
    addresses: null,
    website: null,
    contactEmail: null,
    tagline: null,
    contactPersonName: 'Rauf Test',
    notes: 'Bakıda avtomobil satışı.',
    phone: null,
    workingHours: null,
    logoUrl: null,
    coverPhotoUrls: null,
    offersFinancing: false,
    offersTradeIn: false,
    offersWarranty: false,
    offersTestDrive: false,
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

describe('BusinessApplicationSummary', () => {
  it('shows the Diler role by default and Distributor + make list only when officialRequested', () => {
    const { rerender } = render(<BusinessApplicationSummary detail={application()} />);

    expect(screen.getByText('Diler')).toBeInTheDocument();
    expect(screen.queryByText('İdxalçı')).not.toBeInTheDocument();
    expect(screen.queryByText('Distributor (rəsmi nümayəndə)')).not.toBeInTheDocument();
    expect(screen.queryByText('Rəsmi təmsil etdiyi markalar')).not.toBeInTheDocument();

    rerender(
      <BusinessApplicationSummary
        detail={application({ officialRequested: true, makes: ['Changan', 'BYD'] })}
      />,
    );

    expect(screen.getByText('Distributor (rəsmi nümayəndə)')).toBeInTheDocument();
    expect(screen.getByText('Rəsmi təmsil etdiyi markalar')).toBeInTheDocument();
    expect(screen.getByText('Changan, BYD')).toBeInTheDocument();
  });

  it('shows the subtitle (tagline) when present', () => {
    render(
      <BusinessApplicationSummary
        detail={application({ tagline: 'Avtomobillərin xaricdən gətirilməsi' })}
      />,
    );

    expect(screen.getByText('Qısa təsvir')).toBeInTheDocument();
    expect(screen.getByText('Avtomobillərin xaricdən gətirilməsi')).toBeInTheDocument();
  });

  it('shows the WhatsApp number in the contact section', () => {
    render(
      <BusinessApplicationSummary
        detail={application({ whatsapp: '+994551234567' })}
      />,
    );

    expect(screen.getByText('WhatsApp nömrəsi')).toBeInTheDocument();
    expect(screen.getByText('+994551234567')).toBeInTheDocument();
  });
});
