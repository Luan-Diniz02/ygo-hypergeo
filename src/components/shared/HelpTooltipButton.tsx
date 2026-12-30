import React from 'react';
import { HelpCircle } from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';

interface HelpTooltipButtonProps {
  message: string;
  ariaLabel?: string;
}

/**
 * Unified help icon: preserves native hover tooltip on desktop AND shows a
 * clear info toast on click/tap so mobile users get full access to explanations.
 */
export const HelpTooltipButton: React.FC<HelpTooltipButtonProps> = ({
  message,
  ariaLabel = 'Ajuda',
}) => {
  const pushToast = useDeckStore((s) => s.pushToast);

  return (
    <button
      type="button"
      title={message}
      aria-label={ariaLabel}
      onClick={(e) => {
        e.stopPropagation();
        pushToast('info', message);
      }}
      className="inline-flex items-center justify-center rounded-full p-0.5 text-zinc-500 hover:text-amber-300 transition-colors cursor-help"
    >
      <HelpCircle className="h-3.5 w-3.5" />
    </button>
  );
};
