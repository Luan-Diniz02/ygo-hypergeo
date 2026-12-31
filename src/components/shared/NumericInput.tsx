import React, { useState } from 'react';

interface NumericInputProps {
  value: number;
  min: number;
  max: number;
  fallback?: number;
  onChange: (value: number) => void;
  ariaLabel?: string;
  className?: string;
}

/**
 * Mobile-friendly controlled integer input:
 * - Uses `inputMode="numeric"` (opens clean numeric keypad without browser spinner quirks)
 * - Keeps a local draft string while focused so users can freely clear & retype
 * - Selects existing digits on focus for instant replacement
 * - Commits clamped value on blur or Enter; supports ArrowUp/ArrowDown on desktop
 */
export const NumericInput: React.FC<NumericInputProps> = ({
  value,
  min,
  max,
  fallback,
  onChange,
  ariaLabel,
  className = '',
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [draft, setDraft] = useState(String(value));

  const clamp = (n: number) => Math.min(max, Math.max(min, Math.floor(n)));

  const commit = (raw: string) => {
    const trimmed = raw.trim();
    if (trimmed === '') {
      onChange(clamp(fallback ?? min));
      return;
    }
    const parsed = Number(trimmed);
    if (Number.isNaN(parsed)) {
      onChange(clamp(fallback ?? value));
      return;
    }
    onChange(clamp(parsed));
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      aria-label={ariaLabel}
      value={isFocused ? draft : String(value)}
      onFocus={(e) => {
        setIsFocused(true);
        setDraft(String(value));
        const input = e.currentTarget;
        requestAnimationFrame(() => input.select());
      }}
      onChange={(e) => {
        const digits = e.target.value.replace(/\D/g, '');
        setDraft(digits);
        if (digits !== '') {
          const parsed = Number(digits);
          if (!Number.isNaN(parsed) && parsed >= min && parsed <= max) {
            onChange(parsed);
          }
        }
      }}
      onBlur={() => {
        commit(draft);
        setIsFocused(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          commit(draft);
          setIsFocused(false);
          e.currentTarget.blur();
        } else if (e.key === 'Escape') {
          setDraft(String(value));
          setIsFocused(false);
          e.currentTarget.blur();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          const next = clamp(value + 1);
          onChange(next);
          setDraft(String(next));
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          const next = clamp(value - 1);
          onChange(next);
          setDraft(String(next));
        }
      }}
      className={className}
    />
  );
};

interface CompactStepperProps {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  ariaLabel: string;
  valueClassName?: string;
}

/**
 * 1-tap compact numeric stepper (`− 1 +`) for small integer ranges like `k≥` (1..handSize).
 * Avoids opening the mobile keyboard for single-step adjustments.
 */
export const CompactStepper: React.FC<CompactStepperProps> = ({
  value,
  min,
  max,
  onChange,
  ariaLabel,
  valueClassName = 'text-amber-300',
}) => (
  <div
    role="group"
    aria-label={ariaLabel}
    className="flex items-center rounded border border-white/[0.10] bg-[#0A0B0E] overflow-hidden shrink-0"
  >
    <button
      type="button"
      disabled={value <= min}
      onClick={() => onChange(Math.max(min, value - 1))}
      aria-label={`Diminuir ${ariaLabel}`}
      className="flex h-6 w-5 items-center justify-center text-xs font-bold text-zinc-400 hover:bg-white/[0.08] hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors"
    >
      −
    </button>
    <span
      className={`font-mono-num min-w-[18px] px-0.5 text-center text-xs font-bold select-none ${valueClassName}`}
    >
      {value}
    </span>
    <button
      type="button"
      disabled={value >= max}
      onClick={() => onChange(Math.min(max, value + 1))}
      aria-label={`Aumentar ${ariaLabel}`}
      className="flex h-6 w-5 items-center justify-center text-xs font-bold text-zinc-400 hover:bg-white/[0.08] hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors"
    >
      +
    </button>
  </div>
);
