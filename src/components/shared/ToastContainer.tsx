import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';

export const ToastContainer: React.FC = () => {
  const toasts = useDeckStore((s) => s.toasts);
  const dismissToast = useDeckStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed right-3 left-3 sm:left-auto sm:right-4 bottom-16 lg:bottom-4 z-50 flex flex-col gap-2 sm:max-w-sm pointer-events-none"
    >
      {toasts.map((t) => {
        const styles =
          t.type === 'success'
            ? 'border-emerald-500/35 bg-[#0D1714]/95 text-emerald-200'
            : t.type === 'warning'
              ? 'border-amber-500/35 bg-[#1B150B]/95 text-amber-200'
              : t.type === 'error'
                ? 'border-rose-500/35 bg-[#1D0F13]/95 text-rose-200'
                : 'border-sky-400/35 bg-[#0E151D]/95 text-sky-200';

        const Icon =
          t.type === 'success'
            ? CheckCircle2
            : t.type === 'warning'
              ? AlertTriangle
              : t.type === 'error'
                ? XCircle
                : Info;

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs shadow-xl backdrop-blur-md transition-all ${styles}`}
          >
            <Icon className="h-4 w-4 shrink-0 mt-0.5" />
            <span className="flex-1 leading-relaxed">{t.message}</span>
            <button
              onClick={() => dismissToast(t.id)}
              className="opacity-60 hover:opacity-100 transition-opacity"
              aria-label="Fechar notificação"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
