import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || "Unexpected application error." };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Handled cleanly by fallback UI
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
          <div style={{ maxWidth: 420, textAlign: "center" }}>
            <h2 style={{ marginBottom: 8 }}>Something went wrong</h2>
            <p style={{ color: "#6f6c7c", marginBottom: 16 }}>{this.state.message}</p>
            <button
              type="button"
              className="btn btn-purple"
              onClick={() => window.location.reload()}
            >
              Reload Vervin
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
