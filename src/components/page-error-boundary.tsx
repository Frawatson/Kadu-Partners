/**
 * Page Error Boundary — catches render errors in protected route subtrees.
 * Wrapped around <Outlet /> in partners-layout.tsx.
 */

import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class PageErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Dev log — swap for Sentry in production
    console.error("[PageErrorBoundary]", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center p-16 text-center">
          <p className="font-geist text-lg font-semibold text-kadu-text">Something went wrong</p>
          <p className="mt-2 font-satoshi text-sm text-kadu-gray max-w-sm">
            {this.state.error?.message ?? "An unexpected error occurred."}
          </p>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            className="mt-5 rounded-full bg-kadu-navy px-5 py-2.5 font-satoshi text-sm font-medium text-white hover:bg-[#0d2050] transition-colors"
          >
            Try again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
