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
      let isEn = false;
      try {
        isEn = localStorage.getItem('ygo-hypergeo-locale') === 'en';
      } catch {
        // ignore storage errors
      }

      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#09090B] p-6 text-zinc-100">
          <div className="w-full max-w-md rounded-2xl surface-elevated p-6 text-center space-y-4">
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
              <h1 className="text-sm font-bold text-white">
                {isEn ? 'Something went wrong while rendering' : 'Algo deu errado ao renderizar'}
              </h1>
              <p className="text-xs text-zinc-400">
                {isEn
                  ? 'Your saved decks remain safe in browser IndexedDB. Reload the page to continue.'
                  : 'Seus decks salvos no navegador permanecem intactos no IndexedDB. Recarregue a página para continuar.'}
              </p>
            </div>

            <pre className="max-h-24 overflow-auto rounded-lg surface-recessed p-2.5 text-left text-[10px] text-rose-300/90 font-mono-num">
              {this.state.message}
            </pre>

            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-400 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {isEn ? 'Reload Application' : 'Recarregar Aplicação'}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
