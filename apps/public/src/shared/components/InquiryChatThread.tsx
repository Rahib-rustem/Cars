'use client';

import { useEffect, useMemo, useRef } from 'react';
import { formatTime, formatShortDate } from '@cars/shared';
import { useI18n } from '@/shared/contexts/I18nContext';
import type { InquiryMessage, InquirySender } from '@cars/types';

interface Props {
  messages: InquiryMessage[];
  viewer: InquirySender;
  className?: string;
}

function dayKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

export function InquiryChatThread({ messages, viewer, className = '' }: Props) {
  const { t, locale } = useI18n();
  const bottomRef = useRef<HTMLDivElement>(null);
  const localeTag = locale === 'en' ? 'en-GB' : locale === 'ru' ? 'ru-RU' : 'az-AZ';
  const lastMessageId = messages.at(-1)?.id;

  useEffect(() => {
    const el = bottomRef.current;
    if (!el) return;
    const scroller = el.closest('[data-chat-scroll]');
    if (scroller instanceof HTMLElement) {
      scroller.scrollTop = scroller.scrollHeight;
    }
  }, [messages.length, lastMessageId]);

  const rows = useMemo(() => {
    const todayKey = dayKey(new Date().toISOString());
    const y = new Date();
    y.setDate(y.getDate() - 1);
    const yesterdayKey = dayKey(y.toISOString());
    let lastDay = '';
    return messages.map((msg) => {
      const day = dayKey(msg.createdAt);
      const showDay = day !== lastDay;
      lastDay = day;
      const dayLabel =
        day === todayKey
          ? t('inquiry.day.today')
          : day === yesterdayKey
            ? t('inquiry.day.yesterday')
            : formatShortDate(msg.createdAt, localeTag);
      return { msg, showDay, dayLabel };
    });
  }, [messages, localeTag, t]);

  if (messages.length === 0) {
    return (
      <div className={`flex min-h-full items-center justify-center px-4 py-10 ${className}`}>
        <p className="text-center text-sm text-gray-400">{t('inquiry.emptyChat')}</p>
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col gap-2 px-3 py-3 sm:px-4 ${className}`}
      role="log"
      aria-live="polite"
      aria-label={t('inquiry.chat')}
    >
      {rows.map(({ msg, showDay, dayLabel }) => {
        const mine = msg.sender === viewer;
        return (
          <div key={msg.id} className="flex flex-col">
            {showDay && (
              <div className="my-2 flex justify-center">
                <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] text-gray-500">
                  {dayLabel}
                </span>
              </div>
            )}
            <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed sm:max-w-[75%] ${
                  mine
                    ? 'rounded-br-md bg-primary-600 text-white'
                    : 'rounded-bl-md bg-gray-100 text-gray-900'
                }`}
              >
                {msg.sentByName && (
                  <p className={`mb-0.5 text-[11px] font-semibold ${mine ? 'text-white/80' : 'text-gray-500'}`} data-testid={`sent-by-${msg.id}`}>
                    {msg.sentByName}
                  </p>
                )}
                <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                <time
                  dateTime={msg.createdAt}
                  className={`mt-1 block text-right text-[10px] tabular-nums ${
                    mine ? 'text-white/70' : 'text-gray-400'
                  }`}
                >
                  {formatTime(msg.createdAt, localeTag)}
                </time>
              </div>
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
