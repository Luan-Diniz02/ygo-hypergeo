import React from 'react';
import { HelpCircle, X } from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';

interface QuickGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export const QuickGuideModal: React.FC<QuickGuideModalProps> = ({ open, onClose }) => {
  const isEn = useDeckStore((s) => s.locale) === 'en';

  if (!open) return null;

  const bullets = isEn
    ? [
        {
          dot: 'bg-amber-400',
          labelColor: 'text-amber-300',
          label: 'Import',
          text: 'Paste a YDKE link or upload a .ydk file in Share, or add cards from the search panel.',
        },
        {
          dot: 'bg-emerald-400',
          labelColor: 'text-emerald-300',
          label: 'Tag (1st/2nd)',
          text: 'Click Auto-Tag for staples, paint with the Brush, and toggle 1st/2nd inside any tag when a card changes role by turn order.',
        },
        {
          dot: 'bg-sky-400',
          labelColor: 'text-sky-300',
          label: 'Analyze & Compare',
          text: 'Test ratios with What-If sliders, read the Consistency Curve, check HOPT risk, or Compare (A vs B) for dilution alerts.',
        },
        {
          dot: 'bg-purple-400',
          labelColor: 'text-purple-300',
          label: 'Side & Test Hand',
          text: 'Build 1:1 Side Plans, review every matchup in the Matrix, draw Pre/Post-Side hands, and share via link or PNG card.',
        },
      ]
    : [
        {
          dot: 'bg-amber-400',
          labelColor: 'text-amber-300',
          label: 'Importar',
          text: 'Cole um link YDKE ou envie seu .ydk em Compartilhar, ou busque cartas na barra lateral.',
        },
        {
          dot: 'bg-emerald-400',
          labelColor: 'text-emerald-300',
          label: 'Taguear (1º/2º)',
          text: 'Use o Auto-Tag para staples, pinte cartas com o Pincel e clique em 1º/2º na tag se o papel mudar pela ordem do dado.',
        },
        {
          dot: 'bg-sky-400',
          labelColor: 'text-sky-300',
          label: 'Analisar & Comparar',
          text: 'Simule proporções no What-If, leia a Curva de Consistência, veja o risco HOPT ou Compare (A vs B) para detectar diluição.',
        },
        {
          dot: 'bg-purple-400',
          labelColor: 'text-purple-300',
          label: 'Side & Testar Mão',
          text: 'Monte trocas 1:1 em Planos de Side, compare na Matriz de Matchups, teste mãos Pré/Pós-Side e compartilhe por link ou PNG.',
        },
      ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-guide-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-white/[0.14] bg-[#121318] p-4 shadow-2xl space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-100">
            <HelpCircle className="h-4 w-4 text-amber-400 shrink-0" />
            <h2 id="quick-guide-title">
              {isEn ? 'How to use YGO HyperGeo' : 'Como usar o YGO HyperGeo'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close guide' : 'Fechar guia'}
            className="rounded p-0.5 text-zinc-400 hover:bg-white/[0.08] hover:text-white transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-zinc-300">
          {isEn
            ? 'Build, tag, and measure your deck consistency in 4 quick steps:'
            : 'Monte, tagueie e meça a consistência do seu deck em 4 passos:'}
        </p>

        <ul className="space-y-2 rounded-lg border border-white/[0.06] bg-[#0A0B0E] p-3">
          {bullets.map((b) => (
            <li key={b.label} className="flex items-start gap-2 text-[11.5px] leading-relaxed">
              <span className={`mt-1.5 h-1.5 w-1.5 rounded-full shrink-0 ${b.dot}`} />
              <span className="text-zinc-300">
                <strong className={`font-semibold ${b.labelColor}`}>{b.label}:</strong> {b.text}
              </span>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-zinc-400">
          <div className="flex flex-wrap items-center gap-1.5">
            <kbd className="kbd-chip">/</kbd>
            <span>{isEn ? 'Search' : 'Buscar'}</span>
            <span className="text-zinc-600">·</span>
            <kbd className="kbd-chip">Ctrl+Z</kbd>
            <span>{isEn ? 'Undo' : 'Desfazer'}</span>
            <span className="text-zinc-600">·</span>
            <kbd className="kbd-chip">Esc</kbd>
            <span>{isEn ? 'Close' : 'Fechar'}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-amber-500 px-3 py-1 text-xs font-bold text-zinc-950 hover:bg-amber-400 transition-colors"
          >
            {isEn ? 'Got it' : 'Entendi'}
          </button>
        </div>
      </div>
    </div>
  );
};
