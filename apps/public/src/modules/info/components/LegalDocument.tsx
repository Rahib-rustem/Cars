'use client';

import Link from 'next/link';
import type { LegalSection } from '@cars/shared/info';

interface LegalDocumentProps {
  sections: LegalSection[];
  footnotes?: string[];
  footerLinks: { href: string; label: string }[];
}

export function LegalDocument({ sections, footnotes, footerLinks }: LegalDocumentProps) {
  return (
    <article className="text-[15px] leading-7 text-gray-800">
      {sections.map((section) => (
        <section key={section.id} id={section.id} className="scroll-mt-20">
          {section.variant === 'group' ? (
            <h4 className="mb-4 mt-8 text-sm font-bold uppercase tracking-wide text-gray-900 first:mt-0">
              {section.title}
            </h4>
          ) : (
            <h2 className="mb-3 mt-8 text-base font-bold text-gray-900 first:mt-0">{section.title}</h2>
          )}

          {section.paragraphs.map((p) => (
            <p key={p.slice(0, 48)} className="mb-3">
              {p}
            </p>
          ))}

          {section.bullets && section.bullets.length > 0 && (
            <ul className="mb-3 list-disc space-y-2 pl-5 marker:text-gray-400">
              {section.bullets.map((b) => (
                <li key={b.slice(0, 48)} className="pl-1">
                  {b}
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}

      {footnotes && footnotes.length > 0 && (
        <div className="mt-10 space-y-3 border-t border-gray-100 pt-6 text-sm text-gray-600">
          {footnotes.map((note) => (
            <p key={note.slice(0, 48)}>{note}</p>
          ))}
        </div>
      )}

      <p className="mt-8 text-center text-sm text-gray-400">
        {footerLinks.map((link, i) => (
          <span key={link.href}>
            {i > 0 && ' · '}
            <Link href={link.href} className="text-primary-600 hover:underline">
              {link.label}
            </Link>
          </span>
        ))}
      </p>
    </article>
  );
}
