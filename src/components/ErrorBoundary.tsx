import { Component, type ErrorInfo, type ReactNode } from 'react';

interface State { failed: boolean }

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App crashed', error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center text-foreground">
        <h1 className="font-display text-3xl font-bold tracking-[-0.03em]">Something went wrong</h1>
        <p className="mt-3 max-w-md leading-[1.5] text-muted-foreground">Lekali hit an unexpected problem. Please reload the page.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-8 h-11 rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground transition hover:brightness-110"
        >
          Reload
        </button>
      </div>
    );
  }
}
