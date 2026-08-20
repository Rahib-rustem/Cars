'use client';

import { useReportWebVitals } from 'next/web-vitals';

type WebVitalsMetric = Parameters<Parameters<typeof useReportWebVitals>[0]>[0];

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

/** GA4's documented Web Vitals event shape — see
 * https://nextjs.org/docs/app/api-reference/functions/use-report-web-vitals#sending-results-to-google-analytics
 * CLS arrives as a small decimal (e.g. 0.05); GA4 event values must be integers, so it's the
 * one metric scaled up (×1000) before rounding — every other metric is already in milliseconds. */
export function metricToGtagEvent(metric: WebVitalsMetric): {
  name: string;
  params: { value: number; event_label: string; non_interaction: true };
} {
  return {
    name: metric.name,
    params: {
      value: Math.round(metric.name === 'CLS' ? metric.value * 1000 : metric.value),
      event_label: metric.id,
      non_interaction: true,
    },
  };
}

/** Real-user Core Web Vitals → GA4, per docs/SEO_TODO.md's "Web Vitals / RUM ölçülmür" item.
 * No-ops when GA4 isn't configured (gtag absent) — e.g. local dev. */
export function WebVitalsReporter() {
  useReportWebVitals((metric) => {
    if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
    const { name, params } = metricToGtagEvent(metric);
    window.gtag('event', name, params);
  });

  return null;
}
