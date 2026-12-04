import React, { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'Erro inesperado ao carregar esta seção.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ErrorBoundary capturou erro:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage = 'Não foi possível carregar os dados neste momento.';
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed?.error?.includes('Missing or insufficient permissions')) {
          friendlyMessage =
            'Acesso restrito a esta operação. Verifique se você está autenticado como administrador.';
        }
      } catch {
        // Not a JSON FirestoreErrorInfo
      }

      return (
        <div className="min-h-[50vh] flex items-center justify-center bg-[#F4EFE6] text-[#14202B] px-6 py-16">
          <div className="max-w-lg w-full border border-[#14202B]/15 bg-[#FBF9F4] p-8 rounded-lg">
            <p className="editorial-kicker text-[#6B7A83] mb-3">Icaraí Imóveis</p>
            <h2 className="font-serif-editorial text-2xl font-medium mb-3">
              Algo interrompeu esta visualização
            </h2>
            <p className="text-sm text-[#6B7A83] leading-relaxed mb-6">{friendlyMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#0A1622] text-[#F4EFE6] text-sm font-medium rounded-sm hover:bg-[#10222F] transition-colors cursor-pointer"
            >
              Recarregar página
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
