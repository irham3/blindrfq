import type { ReactNode } from "react";
import { Mark } from "./Mark";

interface Props {
  /** The views of the app, once a wallet is connected. */
  nav?: ReactNode;
  account?: ReactNode;
  children: ReactNode;
}

/** The header and footer around the app. It holds no wallet code, so the server can render it. */
export function AppFrame({ nav, account, children }: Props) {
  return (
    <>
      <a className="skip" href="#app">
        Skip to the content
      </a>
      <header className="app-bar">
        <div className="wrap">
          <a className="brand" href="/">
            <Mark />
            BlindRFQ
          </a>
          {nav}
          {account ?? <p className="account">BSC testnet</p>}
        </div>
      </header>
      <main className="wrap app" id="app">
        {children}
      </main>
      <footer>
        <div className="wrap">
          <nav aria-label="Project">
            <a href="/">How it works</a>
            <a href="/docs">Docs</a>
            <a href="https://github.com/irham3/blindrfq">Source on GitHub</a>
            <a href="https://github.com/irham3/blindrfq/blob/main/SECURITY.md">Security</a>
          </nav>
          <p className="owners">Runs on BSC testnet with free test tokens. The contract source is verified.</p>
        </div>
      </footer>
    </>
  );
}
