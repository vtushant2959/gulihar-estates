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
      message: error?.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#171917] text-[#F5F2EA] flex items-center justify-center px-6">
          <div className="max-w-lg w-full border border-[#F5F2EA]/15 bg-[#1E211E] p-10 text-center">
            <p className="text-[11px] uppercase tracking-[0.28em] text-[#B79A69]">
              Gulihar Estates
            </p>
            <h1 className="mt-4 font-serif text-3xl text-[#F5F2EA]">
              Something interrupted this view.
            </h1>
            <p className="mt-4 text-sm text-[#F5F2EA]/70 leading-relaxed">
              Please reload the page to continue. If you need immediate real estate assistance, reach
              our advisors directly on +91 9220123800.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-6 py-3 bg-[#F5F2EA] text-[#171917] text-[11px] uppercase tracking-[0.22em] hover:bg-[#B79A69] transition-colors"
              >
                Reload Page
              </button>
              <a
                href="tel:+919220123800"
                className="px-6 py-3 border border-[#F5F2EA]/25 text-[#F5F2EA] text-[11px] uppercase tracking-[0.22em] hover:border-[#B79A69] transition-colors"
              >
                Call +91 9220123800
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
