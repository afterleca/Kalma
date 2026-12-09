import React from 'react';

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
      message: error?.message || 'Unexpected runtime fault',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#030303] text-[#ededed] flex items-center justify-center p-6 font-mono">
          <div className="max-w-lg w-full border border-[#2a2a2a] bg-[#080808] p-8 space-y-4">
            <div className="text-[11px] uppercase tracking-[0.2em] text-[#ff6666]">
              [ SYSTEM INTERRUPT ]
            </div>
            <h1 className="text-xl font-bold uppercase text-white tracking-wider">
              Kalma Telemetry Fault
            </h1>
            <p className="text-xs text-[#999999] leading-relaxed">
              A synchronization or runtime error occurred. Reload the session to re-establish archival connection.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-white text-black text-xs font-bold uppercase tracking-widest hover:bg-[#d8d8d8] cursor-pointer"
            >
              [ REINITIALIZE SESSION ]
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
