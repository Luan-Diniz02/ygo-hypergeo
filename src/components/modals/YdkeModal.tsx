import React, { useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, FileUp, Link2, X } from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import {
  decodeYdke,
  encodeYdke,
  exportYdkFile,
  flattenEntries,
  parseYdkFile,
} from '../../engine/ydke';

interface YdkeModalProps {
  open: boolean;
  onClose: () => void;
}

export const YdkeModal: React.FC<YdkeModalProps> = ({ open, onClose }) => {
  const { decks, activeDeckAId, importDeckIds, pushToast } = useDeckStore();
  const deckA = decks.find((d) => d.id === activeDeckAId);

  const [ydkeInput, setYdkeInput] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const currentYdke = useMemo(() => {
    if (!deckA) return '';
    return encodeYdke(
      flattenEntries(deckA.main),
      flattenEntries(deckA.extra),
      flattenEntries(deckA.side)
    );
  }, [deckA]);

  // Live preview of pasted YDKE (Nielsen #5: Error prevention)
  const preview = useMemo(() => {
    if (!ydkeInput.trim()) return null;
    try {
      const decoded = decodeYdke(ydkeInput);
      return { ok: true as const, ...decoded };
    } catch (err) {
      return { ok: false as const, error: (err as Error).message };
    }
  }, [ydkeInput]);

  if (!open || !deckA) return null;

  const handleCopyYdke = async () => {
    try {
      await navigator.clipboard.writeText(currentYdke);
      setCopied(true);
      pushToast('success', 'Link YDKE copiado para a área de transferência!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      pushToast('error', 'Não foi possível copiar automaticamente. Selecione e copie o texto.');
    }
  };

  const handleDownloadYdk = () => {
    const content = exportYdkFile(
      flattenEntries(deckA.main),
      flattenEntries(deckA.extra),
      flattenEntries(deckA.side)
    );
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${deckA.name.replace(/[^a-z0-9-_]/gi, '_')}.ydk`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('success', 'Arquivo .ydk baixado!');
  };

  const handleImportYdke = async () => {
    setImportError(null);
    if (!preview || !preview.ok) {
      setImportError(preview?.error ?? 'Cole um link ydke:// válido antes de importar.');
      return;
    }
    setImporting(true);
    try {
      await importDeckIds(preview.main, preview.extra, preview.side);
      setYdkeInput('');
      onClose();
    } catch (err) {
      setImportError((err as Error).message);
    } finally {
      setImporting(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    setImporting(true);
    try {
      const text = await file.text();
      const parsed = parseYdkFile(text);
      const deckNameFromFile = file.name.replace(/\.ydk$/i, '');
      await importDeckIds(parsed.main, parsed.extra, parsed.side, deckNameFromFile);
      onClose();
    } catch (err) {
      setImportError((err as Error).message);
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-slate-700/80 bg-[#111625] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Link2 className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="text-base font-bold text-white">Importar / Exportar Decklist</h2>
              <p className="text-xs text-slate-400">
                Compatível com EDOPro, Dueling Book, YGOPRODeck e YGO Omega (YDKE e .ydk)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Fechar modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Export Section */}
        <div className="mb-5 rounded-xl border border-slate-800 bg-[#0B0E17] p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Exportar "{deckA.name}"
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyYdke}
                className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1 text-xs font-bold text-slate-950 hover:bg-amber-400 transition-colors"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copiado!' : 'Copiar YDKE'}
              </button>
              <button
                onClick={handleDownloadYdk}
                className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-700 transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                Baixar .ydk
              </button>
            </div>
          </div>
          <textarea
            readOnly
            rows={2}
            value={currentYdke}
            onFocus={(e) => e.target.select()}
            className="font-mono-num w-full resize-none rounded-lg border border-slate-800 bg-[#111625] p-2 text-[11px] text-slate-300 focus:border-amber-500/50 focus:outline-none"
          />
        </div>

        {/* Import Section */}
        <div className="rounded-xl border border-slate-800 bg-[#0B0E17] p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Importar para "{deckA.name}"
            </span>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={importing}
              className="flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1 text-xs font-semibold text-sky-300 hover:bg-sky-500/20 transition-colors"
            >
              <FileUp className="h-3.5 w-3.5" />
              Abrir arquivo .ydk
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".ydk,.txt"
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>

          <textarea
            rows={3}
            placeholder="Cole aqui um link ydke://... (ex: ydke://...!...!...!)"
            value={ydkeInput}
            onChange={(e) => {
              setYdkeInput(e.target.value);
              setImportError(null);
            }}
            className="font-mono-num w-full resize-none rounded-lg border border-slate-700 bg-[#111625] p-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
          />

          {/* Real-time validation feedback */}
          {preview && preview.ok && (
            <div className="mt-2 flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-300">
              <span>
                Link válido: <strong>{preview.main.length}</strong> Main ·{' '}
                <strong>{preview.extra.length}</strong> Extra ·{' '}
                <strong>{preview.side.length}</strong> Side
              </span>
              <span className="text-[11px] text-emerald-400/80">
                Tags de cartas mantidas serão preservadas
              </span>
            </div>
          )}

          {((preview && !preview.ok) || importError) && (
            <div className="mt-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-300">
              {importError ?? (preview && !preview.ok ? preview.error : '')}
            </div>
          )}

          <div className="mt-3 flex justify-end gap-2">
            <button
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-3.5 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              Cancelar
            </button>
            <button
              onClick={handleImportYdke}
              disabled={importing || !preview?.ok}
              className="rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {importing ? 'Carregando cartas da API...' : 'Importar YDKE'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
