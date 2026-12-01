import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  inline?: boolean;
}

interface State { failed: boolean }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Lekali view crashed', error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const { inline } = this.props;
    return (
      <div className={inline ? 'container-x flex min-h-[50vh] flex-col items-center justify-center py-16 text-center' : 'flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center text-foreground'}>
        <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-foreground">Something went wrong</h1>
        <p className="mt-3 max-w-md leading-[1.5] text-muted-foreground">
          {inline ? 'This page hit an unexpected problem. The rest of Lekali still works.' : 'Lekali hit an unexpected problem. Please reload the page.'}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="h-11 rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground transition hover:brightness-110"
          >
            Reload
          </button>
          {inline && (
            <a href="/" className="inline-flex h-11 items-center rounded-full border px-6 text-sm font-bold text-foreground transition hover:border-primary/50">
              Go home
            </a>
          )}
        </div>
      </div>
    );
  }
}
