import { describe, expect, it } from 'vitest';
import { businessTabBadgeKind } from './useBusinessTabAttention';

describe('businessTabBadgeKind', () => {
  it('shows pending while an application is waiting for review', () => {
    expect(businessTabBadgeKind({
      application: { id: 1, status: 'PENDING', reviewedAt: null },
      unreadDecisionCount: 0,
      seenKey: null,
    })).toBe('pending');
  });

  it('hides the badge when there is no application', () => {
    expect(businessTabBadgeKind({
      application: null,
      unreadDecisionCount: 0,
      seenKey: null,
    })).toBeNull();
  });

  it('shows a decision badge for an unseen approval', () => {
    expect(businessTabBadgeKind({
      application: { id: 9, status: 'APPROVED', reviewedAt: '2026-08-28' },
      unreadDecisionCount: 0,
      seenKey: null,
    })).toBe('decision');
  });

  it('hides a decision badge after the tab has been opened', () => {
    expect(businessTabBadgeKind({
      application: { id: 9, status: 'APPROVED', reviewedAt: '2026-08-28' },
      unreadDecisionCount: 0,
      seenKey: '9:APPROVED:2026-08-28',
    })).toBeNull();
  });

  it('prefers an unread decision notification over pending', () => {
    expect(businessTabBadgeKind({
      application: { id: 1, status: 'PENDING', reviewedAt: null },
      unreadDecisionCount: 1,
      seenKey: null,
    })).toBe('decision');
  });
});
