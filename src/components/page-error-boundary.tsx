/**
 * Page Error Boundary — catches render errors in protected route subtrees.
 *
 * Wrapped around <Outlet /> in partners-layout.tsx. The boundary stays
 * mounted across navigations (so descendant component state survives a
 * route change). When `pathname` changes after the boundary has caught
 * an error, the error is cleared automatically so the next page renders
 * cleanly. Without this auto-reset, the user would have to click "Try
 * again" to escape a sticky error state.
 */

import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";

interface Props {
  children: ReactNode;
  /** When this changes after `hasError === true`, the boundary auto-resets. */
  pathname?: string;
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

  componentDidUpdate(prevProps: Props) {
    if (
      this.state.hasError &&
      prevProps.pathname !== this.props.pathname
    ) {
      this.setState({ hasError: false, error: null });
    }
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center p-16 text-center">
          <p className="font-geist text-lg font-semibold text-kadu-text">Something went wrong</p>
          <p className="mt-2 font-satoshi text-sm text-kadu-gray max-w-sm">
            {this.state.error?.message ?? "An unexpected error occurred."}
          </p>
          <button
            type="button"
            onClick={this.handleRetry}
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
