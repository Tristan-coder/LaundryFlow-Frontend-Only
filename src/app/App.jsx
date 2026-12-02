import { Component } from "react";
import { AppRouter } from "./router.jsx";
import { LaundryProvider } from "./providers/LaundryProvider.jsx";

class WorkspaceErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="route-message">
        <h1>Couldn’t open LaundryFlow</h1>
        <p>
          Your saved records haven’t been reset. Reload the page to try again.
        </p>
        <button
          className="btn primary"
          onClick={() => window.location.reload()}
        >
          Reload workspace
        </button>
      </main>
    );
  }
}

export function App() {
  return (
    <WorkspaceErrorBoundary>
      <LaundryProvider>
        <AppRouter />
      </LaundryProvider>
    </WorkspaceErrorBoundary>
  );
}
