import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { HelpCircle, X } from 'lucide-react';

export interface HelpBullet {
  label: string;
  text: string;
  accent?: 'emerald' | 'amber' | 'rose' | 'indigo' | 'sky';
}

interface HelpTooltipButtonProps {
  title: string;
  description: string;
  bullets?: HelpBullet[];
  footer?: string;
  ariaLabel?: string;
}

const ACCENT_DOT: Record<NonNullable<HelpBullet['accent']>, string> = {
  emerald: 'bg-emerald-400',
  amber: 'bg-amber-400',
  rose: 'bg-rose-400',
  indigo: 'bg-indigo-400',
  sky: 'bg-sky-400',
};

const ACCENT_LABEL: Record<NonNullable<HelpBullet['accent']>, string> = {
  emerald: 'text-emerald-300',
  amber: 'text-amber-300',
  rose: 'text-rose-300',
  indigo: 'text-indigo-300',
  sky: 'text-sky-300',
};

/**
 * Unified click/tap help popover (desktop & mobile).
 * Stays open until the user dismisses it (click outside, X button, or Esc).
 */
export const HelpTooltipButton: React.FC<HelpTooltipButtonProps> = ({
  title,
  description,
  bullets,
  footer,
  ariaLabel = 'Ajuda',
}) => {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; isMobile: boolean }>({
    top: 0,
    left: 0,
    isMobile: false,
  });
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const computePosition = () => {
    const isMobile = window.innerWidth < 640;
    if (isMobile || !btnRef.current) {
      return { top: 0, left: 0, isMobile: true };
    }

    const rect = btnRef.current.getBoundingClientRect();
    const cardWidth = 340;
    const estHeight = 240;
    const margin = 16;

    let left = rect.left - 12;
    if (left + cardWidth > window.innerWidth - margin) {
      left = window.innerWidth - cardWidth - margin;
    }
    if (left < margin) left = margin;

    let top = rect.bottom + 8;
    if (top + estHeight > window.innerHeight - margin && rect.top - estHeight - 8 > margin) {
      top = rect.top - estHeight - 8;
    }

    return { top, left, isMobile: false };
  };

  useEffect(() => {
    if (!open) return;
    setPos(computePosition());

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        panelRef.current &&
        !panelRef.current.contains(target) &&
        btnRef.current &&
        !btnRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    const handleResize = () => setPos(computePosition());

    window.addEventListener('keydown', handleKey);
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [open]);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          if (!open) setPos(computePosition());
          setOpen((v) => !v);
        }}
        className={`inline-flex items-center justify-center rounded-full p-0.5 transition-colors cursor-pointer ${
          open ? 'text-amber-300 bg-amber-500/15' : 'text-zinc-500 hover:text-amber-300'
        }`}
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>

      {open &&
        createPortal(
          pos.isMobile ? (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
              onClick={() => setOpen(false)}
            >
              <div
                ref={panelRef}
                role="dialog"
                aria-label={title}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-sm rounded-xl border border-white/[0.14] bg-[#121318] p-4 shadow-2xl space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-100">
                    <HelpCircle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                    <span>{title}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Fechar ajuda"
                    className="rounded p-0.5 text-zinc-400 hover:bg-white/[0.08] hover:text-white transition-colors"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <p className="text-xs leading-relaxed text-zinc-300">{description}</p>

                {bullets && bullets.length > 0 && (
                  <ul className="space-y-1.5 rounded-lg border border-white/[0.06] bg-[#0A0B0E] p-2.5">
                    {bullets.map((b) => (
                      <li key={b.label} className="flex items-start gap-2 text-[11px] leading-relaxed">
                        <span
                          className={`mt-1.5 h-1.5 w-1.5 rounded-full shrink-0 ${
                            b.accent ? ACCENT_DOT[b.accent] : 'bg-zinc-400'
                          }`}
                        />
                        <span className="text-zinc-300">
                          <strong
                            className={`font-semibold ${
                              b.accent ? ACCENT_LABEL[b.accent] : 'text-zinc-100'
                            }`}
                          >
                            {b.label}:
                          </strong>{' '}
                          {b.text}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                {footer && (
                  <p className="text-[11px] leading-relaxed text-zinc-400">{footer}</p>
                )}
              </div>
            </div>
          ) : (
            <div
              ref={panelRef}
              role="dialog"
              aria-label={title}
              style={{ top: pos.top, left: pos.left }}
              onClick={(e) => e.stopPropagation()}
              className="fixed z-50 w-[340px] rounded-xl border border-white/[0.14] bg-[#121318]/98 p-3.5 shadow-2xl backdrop-blur-md space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-100">
                  <HelpCircle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                  <span>{title}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Fechar ajuda"
                  className="rounded p-0.5 text-zinc-400 hover:bg-white/[0.08] hover:text-white transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <p className="text-[11.5px] leading-relaxed text-zinc-300">{description}</p>

              {bullets && bullets.length > 0 && (
                <ul className="space-y-1.5 rounded-lg border border-white/[0.06] bg-[#0A0B0E] p-2.5">
                  {bullets.map((b) => (
                    <li key={b.label} className="flex items-start gap-2 text-[11px] leading-relaxed">
                      <span
                        className={`mt-1.5 h-1.5 w-1.5 rounded-full shrink-0 ${
                          b.accent ? ACCENT_DOT[b.accent] : 'bg-zinc-400'
                        }`}
                      />
                      <span className="text-zinc-300">
                        <strong
                          className={`font-semibold ${
                            b.accent ? ACCENT_LABEL[b.accent] : 'text-zinc-100'
                          }`}
                        >
                          {b.label}:
                        </strong>{' '}
                        {b.text}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {footer && <p className="text-[11px] leading-relaxed text-zinc-400">{footer}</p>}
            </div>
          ),
          document.body
        )}
    </>
  );
};
