import { Component, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

/** Shows a way on when the page itself breaks. Without it React leaves a blank screen. */
export class Recover extends Component<Props, { broken: boolean }> {
  override state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  override componentDidCatch(error: unknown) {
    console.error(error);
  }

  override render() {
    if (!this.state.broken) return this.props.children;
    return (
      <main className="lost">
        <h1>This page stopped working</h1>
        <p>
          Your lots, bids and balances are on the chain and are not affected. Reload the page. If it stops again, check
          your connection.
        </p>
        <button type="button" className="btn white" onClick={() => location.reload()}>
          Reload the page
        </button>
      </main>
    );
  }
}
