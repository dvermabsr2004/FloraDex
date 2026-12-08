import { useState } from 'react';
import { MoreInfo } from '../types/plant';

interface MoreInfoAccordionProps {
  moreInfo: MoreInfo;
}

export function MoreInfoAccordion({ moreInfo }: MoreInfoAccordionProps) {
  const [isOpen, setIsOpen] = useState(false);

  if (
    moreInfo.sections.length === 0 &&
    !moreInfo.source_url &&
    !moreInfo.credit
  ) {
    return null;
  }

  return (
    <div className="rounded-2xl bg-jungle-bg/65 border border-jungle-border overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-jungle-surface-soft/50 transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2 font-title text-[14px] font-bold text-jungle-text">
          <span
            className="material-symbols-outlined text-[20px] text-jungle-gold-light material-symbols-filled"
            aria-hidden="true"
          >
            auto_stories
          </span>
          <span>Learn more</span>
        </span>
        <span
          className={`material-symbols-outlined text-[20px] text-jungle-muted transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        >
          expand_more
        </span>
      </button>

      {isOpen && (
        <div className="px-4 pb-4 pt-2 flex flex-col gap-2.5 border-t border-jungle-border/60">
          {moreInfo.sections.map((section, idx) => (
            <details
              key={`${section.title}-${idx}`}
              open={idx === 0}
              className="group rounded-xl bg-jungle-card/80 p-3 border border-jungle-border/70"
            >
              <summary className="list-none flex items-center justify-between gap-2 font-title text-[14px] font-bold text-jungle-text cursor-pointer">
                <span>{section.title}</span>
                <span
                  className="material-symbols-outlined text-[18px] text-jungle-muted group-open:rotate-180 transition-transform"
                  aria-hidden="true"
                >
                  expand_more
                </span>
              </summary>
              <p className="mt-2 text-[13px] text-jungle-muted leading-relaxed line-clamp-5">
                {section.text}
              </p>
            </details>
          ))}

          {(moreInfo.source_url || moreInfo.credit) && (
            <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-[12px] text-jungle-muted">
              {moreInfo.credit && <span>{moreInfo.credit}</span>}
              {moreInfo.source_url && (
                <a
                  href={moreInfo.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-jungle-gold-light hover:underline"
                >
                  <span>Read source</span>
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    open_in_new
                  </span>
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
