import React, { useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, FileUp, Link2, Share2, X } from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import {
  decodeYdke,
  encodeYdke,
  exportYdkFile,
  parseYdkFile,
} from '../../engine/ydke';
import { buildShareUrl } from '../../engine/shareLink';
import { useT } from '../../i18n/translations';

interface YdkeModalProps {
  open: boolean;
  onClose: () => void;
}

export const YdkeModal: React.FC<YdkeModalProps> = ({ open, onClose }) => {
  const decks = useDeckStore((s) => s.decks);
  const activeDeckAId = useDeckStore((s) => s.activeDeckAId);
  const locale = useDeckStore((s) => s.locale);
  const importDeckIds = useDeckStore((s) => s.importDeckIds);
  const pushToast = useDeckStore((s) => s.pushToast);
  const t = useT();
  const deckA = decks.find((d) => d.id === activeDeckAId);

  const [ydkeInput, setYdkeInput] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [copiedYdke, setCopiedYdke] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const currentYdke = useMemo(() => {
    if (!deckA) return '';
    return encodeYdke(deckA.main, deckA.extra, deckA.side);
  }, [deckA]);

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

  const handleCopyShareLink = async () => {
    try {
      const url = await buildShareUrl(deckA);
      await navigator.clipboard.writeText(url);
      setCopiedShare(true);
      pushToast(
        'success',
        locale === 'en'
          ? 'Shareable link copied (includes tags, TurnScopes & scenarios)!'
          : 'Link compartilhável copiado (inclui tags, turnos e cenários)!'
      );
      setTimeout(() => setCopiedShare(false), 2200);
    } catch {
      pushToast(
        'error',
        locale === 'en'
          ? 'Could not copy share link automatically.'
          : 'Não foi possível copiar o link automaticamente.'
      );
    }
  };

  const handleCopyYdke = async () => {
    try {
      await navigator.clipboard.writeText(currentYdke);
      setCopiedYdke(true);
      pushToast(
        'success',
        locale === 'en' ? 'YDKE link copied to clipboard!' : 'Link YDKE copiado para a área de transferência!'
      );
      setTimeout(() => setCopiedYdke(false), 2000);
    } catch {
      pushToast(
        'error',
        locale === 'en'
          ? 'Could not copy automatically. Select and copy the text.'
          : 'Não foi possível copiar automaticamente. Selecione e copie o texto.'
      );
    }
  };

  const handleDownloadYdk = () => {
    const content = exportYdkFile(deckA.main, deckA.extra, deckA.side);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${deckA.name.replace(/[^a-z0-9-_]/gi, '_')}.ydk`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('success', locale === 'en' ? '.ydk file downloaded!' : 'Arquivo .ydk baixado!');
  };

  const handleImportYdke = async () => {
    setImportError(null);
    if (!preview || !preview.ok) {
      setImportError(
        preview?.error ??
          (locale === 'en'
            ? 'Paste a valid ydke:// link before importing.'
            : 'Cole um link ydke:// válido antes de importar.')
      );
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
    if (file.size > 256 * 1024) {
      setImportError(
        locale === 'en'
          ? 'File too large (256 KB max).'
          : 'Arquivo muito grande (limite máximo de 256 KB).'
      );
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    setImporting(true);
    try {
      const text = await file.text();
      const parsed = parseYdkFile(text);
      const deckNameFromFile = file.name.replace(/\.ydk$/i, '').trim().slice(0, 80);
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
      role="dialog"
      aria-modal="true"
      aria-labelledby="ydke-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl surface-elevated p-5 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between border-b border-white/[0.08] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-400">
              <Link2 className="h-4 w-4" />
            </div>
            <div>
              <h2 id="ydke-modal-title" className="text-sm font-bold text-zinc-100">{t.modalTitle}</h2>
              <p className="text-[11px] text-zinc-400">{t.modalSubtitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/[0.07] hover:text-white transition-colors"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Full Shareable Link (Deck + Tags + TurnScopes + Scenarios) */}
        <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-emerald-300">
                <Share2 className="h-3.5 w-3.5" />
                {t.shareLinkTitle}
              </div>
              <p className="mt-1 text-[11px] text-zinc-300">{t.shareLinkDesc}</p>
            </div>
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-400 transition-colors"
            >
              {copiedShare ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
              {copiedShare ? t.linkCopied : t.copyShareLink}
            </button>
          </div>
        </div>

        {/* Export YDKE / .ydk Section */}
        <div className="mb-4 rounded-xl surface-recessed p-3.5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-zinc-300">
              {t.exportTitle}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyYdke}
                className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1 text-xs font-bold text-zinc-950 hover:bg-amber-400 transition-colors"
              >
                {copiedYdke ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedYdke ? t.copied : t.copyYdke}
              </button>
              <button
                onClick={handleDownloadYdk}
                className="flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.04] px-3 py-1 text-xs font-semibold text-zinc-200 hover:bg-white/[0.08] transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                {t.downloadYdk}
              </button>
            </div>
          </div>
          <textarea
            readOnly
            rows={3}
            value={currentYdke}
            onFocus={(e) => e.target.select()}
            className="font-mono-num w-full resize-none rounded-lg border border-white/[0.08] bg-[#121318] p-2 text-[11px] text-zinc-300 focus:border-amber-500/50 focus:outline-none"
          />
        </div>

        {/* Import Section */}
        <div className="rounded-xl surface-recessed p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-zinc-300">
              {t.importTitle}
            </span>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={importing}
              className="flex items-center gap-1.5 rounded-lg border border-sky-400/30 bg-sky-400/10 px-2.5 py-1 text-xs font-semibold text-sky-300 hover:bg-sky-400/20 transition-colors"
            >
              <FileUp className="h-3.5 w-3.5" />
              {t.openYdkFile}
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
            placeholder={t.ydkePlaceholder}
            value={ydkeInput}
            onChange={(e) => {
              setYdkeInput(e.target.value);
              setImportError(null);
            }}
            className="font-mono-num w-full resize-none rounded-lg border border-white/[0.10] bg-[#121318] p-2.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
          />

          {preview && preview.ok && (
            <div className="mt-2 flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-300">
              <span>
                {t.validLink}: <strong>{preview.main.length}</strong> Main ·{' '}
                <strong>{preview.extra.length}</strong> Extra ·{' '}
                <strong>{preview.side.length}</strong> Side
              </span>
              <span className="text-[11px] text-emerald-400/80">{t.tagsPreserved}</span>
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
              className="rounded-lg border border-white/[0.12] px-3.5 py-1.5 text-xs font-semibold text-zinc-300 hover:bg-white/[0.06] transition-colors"
            >
              {t.cancel}
            </button>
            <button
              onClick={handleImportYdke}
              disabled={importing || !preview?.ok}
              className="rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-bold text-zinc-950 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {importing ? t.importingCards : t.importYdkeBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
