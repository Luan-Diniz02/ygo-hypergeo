import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Ocorreu um erro inesperado na interface.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[YGO HyperGeo Studio] Uncaught error:', error, info.componentStack);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#0B0E17] p-6 text-slate-100">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#111625] p-6 text-center shadow-2xl space-y-4">
            <div className="mx-auto flex items-center justify-center gap-2">
              <BrandLogo className="h-9 w-9" />
              <span className="text-base font-bold tracking-tight text-white">
                YGO HyperGeo Studio
              </span>
            </div>

            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-rose-500/40 bg-rose-500/15 text-rose-400">
              <AlertTriangle className="h-5 w-5" />
            </div>

            <div className="space-y-1.5">
              <h1 className="text-sm font-bold text-white">Algo deu errado ao renderizar</h1>
              <p className="text-xs text-slate-400">
                Seus decks salvos no navegador permanecem intactos no IndexedDB. Recarregue a
                página para continuar.
              </p>
            </div>

            <pre className="max-h-24 overflow-auto rounded-lg border border-slate-800 bg-[#0B0E17] p-2.5 text-left text-[10px] text-rose-300/90 font-mono-num">
              {this.state.message}
            </pre>

            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Recarregar Aplicação
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
