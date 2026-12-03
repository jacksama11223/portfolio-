import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Portfolio ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#ECF6FD] p-6 text-center text-[#0A2540]">
          <h2 className="font-display text-3xl font-bold">JackDEV Studio</h2>
          <p className="mt-2 max-w-md text-base text-[#335470]">
            Something interrupted the workspace. Reload to restore the studio session.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-lg bg-[#0284C7] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0369A1]"
          >
            Reload Studio
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
