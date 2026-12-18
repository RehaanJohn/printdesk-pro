import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertCircle } from "lucide-react";

interface Props {
  children?: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="p-6 pd-card pd-reticle border-destructive/35 bg-destructive/5 text-rose-300 m-6 flex flex-col items-center justify-center min-h-[300px]">
          <AlertCircle className="size-9 mb-4 text-rose-400" strokeWidth={1.5} />
          <h2 className="pd-section-title mb-2 text-foreground">Something went wrong</h2>
          <p className="text-sm text-muted-foreground max-w-md text-center mb-5">
            {this.state.error?.message || "An unexpected error occurred in the application."}
          </p>
          <button
            className="pd-btn pd-btn-outline border-destructive/40 text-rose-200 hover:bg-destructive/15"
            onClick={() => {
              this.setState({ hasError: false, error: null });
              window.location.reload();
            }}
          >
            Reload Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
