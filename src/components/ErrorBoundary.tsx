import { Component, type ErrorInfo, type ReactNode } from 'react';
import { getQuotaErrorLink } from '../lib/firebase';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
  isQuota: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
    isQuota: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    let displayMessage = error.message || 'An unexpected error occurred.';
    let isQuota = displayMessage.toLowerCase().includes('quota exceeded');
    try {
      const parsed = JSON.parse(displayMessage) as { error?: string };
      if (parsed && typeof parsed.error === 'string') {
        displayMessage = parsed.error;
        isQuota = parsed.error.toLowerCase().includes('quota exceeded');
      }
    } catch {
      // keep raw message
    }
    return {
      hasError: true,
      message: displayMessage,
      isQuota,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application error caught by boundary:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFF9F5] flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white border border-[#F3E1D8] rounded-2xl p-8 shadow-sm">
            <h1 className="font-display text-2xl font-medium text-[#2D1B36]">
              Something interrupted the ledger
            </h1>
            <p className="mt-3 text-sm text-[#6B5B73] leading-relaxed">
              {this.state.isQuota
                ? 'The daily Firestore free-tier quota has been reached. Quotas reset at midnight Pacific time.'
                : this.state.message}
            </p>
            {this.state.isQuota && (
              <a
                href={getQuotaErrorLink()}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-block text-sm font-medium text-[#E11D48] underline underline-offset-4"
              >
                Open Firestore usage settings
              </a>
            )}
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 text-sm font-medium text-white bg-[#E11D48] rounded-xl hover:bg-[#BE123C] transition-colors cursor-pointer whitespace-nowrap"
              >
                Reload page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
