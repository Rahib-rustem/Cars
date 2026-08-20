import { describe, expect, it } from 'vitest';
import { metricToGtagEvent } from './WebVitalsReporter';

describe('metricToGtagEvent', () => {
  it('passes millisecond metrics through as rounded integers', () => {
    const event = metricToGtagEvent({
      id: 'v1-123',
      name: 'LCP',
      value: 2412.7,
      delta: 2412.7,
      rating: 'good',
      navigationType: 'navigate',
      entries: [],
    });

    expect(event.name).toBe('LCP');
    expect(event.params).toEqual({
      value: 2413,
      event_label: 'v1-123',
      non_interaction: true,
    });
  });

  it('scales CLS by 1000 before rounding — GA4 requires integer values', () => {
    const event = metricToGtagEvent({
      id: 'v1-456',
      name: 'CLS',
      value: 0.0834,
      delta: 0.0834,
      rating: 'needs-improvement',
      navigationType: 'navigate',
      entries: [],
    });

    expect(event.params.value).toBe(83);
  });

  it('marks every event as non-interaction so it does not affect bounce rate', () => {
    const event = metricToGtagEvent({
      id: 'v1-789',
      name: 'INP',
      value: 180,
      delta: 180,
      rating: 'good',
      navigationType: 'navigate',
      entries: [],
    });

    expect(event.params.non_interaction).toBe(true);
  });
});
