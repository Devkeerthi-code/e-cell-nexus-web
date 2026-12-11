import { Component, type ErrorInfo, type ReactNode } from "react";
import { ErrorScreen } from "./ErrorScreen";

/** `landmark`: render the fallback as the page's <main> (only for the outermost boundary). */
type Props = { children: ReactNode; resetKey?: string; landmark?: boolean };
type State = { error: Error | null };

// After a deploy, an open tab can ask for a code chunk that no longer exists.
const isStaleBundle = (e: Error) => /dynamically imported module|Importing a module script failed|ChunkLoadError/i.test(e.message);

/**
 * Catches render errors so a crash shows a designed page instead of a blank screen. Uses plain links and no
 * content hooks, because whatever crashed may be the router or the content layer itself.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Render error:", error, info.componentStack);
  }

  componentDidUpdate(prev: Props) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    const stale = isStaleBundle(error);
    const Wrapper = this.props.landmark ? "main" : "div";
    return (
      <Wrapper id={this.props.landmark ? "main" : undefined} role="alert">
        <ErrorScreen
          code={stale ? "↻" : "500"}
          kicker={stale ? "NEW VERSION" : "SOMETHING BROKE"}
          title={stale ? "The site was updated" : "Short circuit"}
          text={stale ? "A newer version went live while this tab was open. Reload to pick it up." : "This part of the site hit an error. Reloading usually fixes it; if it doesn't, the rest of the site still works."}
        >
          <div className="mt-9 flex flex-wrap gap-3">
            <button type="button" onClick={() => window.location.reload()} className="btn btn-gold cursor-pointer border-0">
              Reload page
            </button>
            <a href="/" className="btn btn-outline">
              Back to home
            </a>
          </div>
        </ErrorScreen>
      </Wrapper>
    );
  }
}
