import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { FaqEntry } from '../../data/faqData';

interface FaqAccordionProps {
  items: FaqEntry[];
  eyebrow?: string;
  heading?: string;
  dark?: boolean;
}

export function FaqAccordion({
  items,
  eyebrow = 'FREQUENTLY ASKED QUESTIONS',
  heading = 'Common Questions & Advisory Guidance',
  dark = false,
}: FaqAccordionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  if (items.length === 0) return null;

  return (
    <div>
      {eyebrow && (
        <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">{eyebrow}</p>
      )}
      {heading && (
        <h2
          className={`mt-2 font-serif text-3xl sm:text-4xl ${
            dark ? 'text-[#F5F2EA]' : 'text-[#171917]'
          }`}
        >
          {heading}
        </h2>
      )}

      <div
        className={`mt-6 divide-y border-y ${
          dark
            ? 'divide-[#F5F2EA]/12 border-[#F5F2EA]/12'
            : 'divide-[#171917]/12 border-[#171917]/12'
        }`}
      >
        {items.map((item, idx) => {
          const isOpen = openIndex === idx;
          const panelId = `faq-panel-${idx}`;
          const buttonId = `faq-trigger-${idx}`;

          return (
            <div key={item.question} className="py-1">
              <h3>
                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex((prev) => (prev === idx ? null : idx))}
                  className="flex w-full items-center justify-between gap-4 py-4 text-left"
                >
                  <span
                    className={`font-serif text-xl font-medium ${
                      dark ? 'text-[#F5F2EA]' : 'text-[#171917]'
                    }`}
                  >
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#B79A69] transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </h3>
              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                hidden={!isOpen}
                className={`pb-5 pr-6 text-sm leading-relaxed ${
                  dark ? 'text-[#A7A49B]' : 'text-[#5A5952]'
                }`}
              >
                {item.answer}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
