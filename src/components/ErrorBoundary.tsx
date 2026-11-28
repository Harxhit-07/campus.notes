import React, { Component, ErrorInfo, ReactNode } from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  friendlyMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    friendlyMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    let friendly = 'An unexpected error interrupted this view. Please reload to continue.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error && String(parsed.error).toLowerCase().includes('permission')) {
        friendly = 'You do not have permission for this action. Sign in with your verified account and try again.';
      }
    } catch {
      if (error.message && error.message.length < 180) {
        friendly = error.message;
      }
    }
    return { hasError: true, friendlyMessage: friendly };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8F9FC] dark:bg-[#10172A] px-6 py-12">
          <div className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] p-8 text-center shadow-xl">
            <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#7047EB]/15 text-[#7047EB] dark:text-[#C8B6FF]">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Something interrupted Campus Connect
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {this.state.friendlyMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7047EB] to-[#3985FF] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#7047EB]/25 transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
              <RefreshCw className="h-4 w-4" />
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
