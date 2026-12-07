import React from 'react';
import * as Accordion from '@radix-ui/react-accordion';
import { ChevronDown } from 'lucide-react';
import type { TranslationContent } from '../i18n/translations';

interface FaqSectionProps {
  t: TranslationContent['faq'];
}

export const FaqSection: React.FC<FaqSectionProps> = ({ t }) => {
  return (
    <section id="faq" className="bg-[var(--bg-subtle)] py-16 sm:py-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <h2 className="font-display text-3xl font-bold tracking-[-0.025em] text-[var(--text-primary)] sm:text-4xl">
          {t.title}
        </h2>

        <Accordion.Root
          type="single"
          collapsible
          defaultValue="item-0"
          className="mt-8 flex flex-col gap-3"
        >
          {t.items.map((item, idx) => (
            <Accordion.Item
              key={item.q}
              value={`item-${idx}`}
              className="overflow-hidden rounded-[18px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
            >
              <Accordion.Header>
                <Accordion.Trigger className="group flex min-h-[56px] w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-start text-base font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]/50">
                  <span>{item.q}</span>
                  <ChevronDown
                    className="h-5 w-5 shrink-0 text-[var(--text-secondary)] transition-transform duration-200 ease-out group-data-[state=open]:rotate-180"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content className="px-5 pb-5 text-sm leading-relaxed text-[var(--text-secondary)]">
                {item.a}
              </Accordion.Content>
            </Accordion.Item>
          ))}
        </Accordion.Root>
      </div>
    </section>
  );
};
