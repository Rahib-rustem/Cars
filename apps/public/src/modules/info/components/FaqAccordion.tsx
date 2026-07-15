'use client';

import { useState } from 'react';
import { ChevronDownIcon } from '@cars/ui/icons';
import { cn } from '@cars/ui';
import type { FaqCategory } from '@cars/shared/info';

interface FaqAccordionProps {
  categories: FaqCategory[];
}

export function FaqAccordion({ categories }: FaqAccordionProps) {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-10">
      {categories.map((category) => (
        <section key={category.id} aria-labelledby={`faq-${category.id}`}>
          <h2 id={`faq-${category.id}`} className="text-xl font-bold text-gray-900">
            {category.title}
          </h2>
          <ul className="mt-4 flex flex-col gap-2">
            {category.items.map((item) => {
              const isOpen = openId === item.id;
              return (
                <li key={item.id} className="overflow-hidden rounded-xl border border-gray-100 bg-white">
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                    aria-expanded={isOpen}
                    onClick={() => setOpenId(isOpen ? null : item.id)}
                  >
                    <span className="font-medium text-gray-900">{item.question}</span>
                    <ChevronDownIcon
                      size={18}
                      className={cn('shrink-0 text-gray-400 transition-transform', isOpen && 'rotate-180')}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-gray-50 px-5 pb-4 pt-1 text-sm leading-relaxed text-gray-600">
                      {item.answer}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
