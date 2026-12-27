import { lazy, Suspense } from "react";
import { AppFrame } from "./components/AppFrame";
import { Recover } from "./components/Recover";
import { deployment } from "./lib/deployment";

const Desk = lazy(() => import("./Desk"));

function Waiting({ children }: { children: string }) {
  return (
    <AppFrame>
      <h1>Sell a block, or bid on one</h1>
      <p className="lead">{children}</p>
    </AppFrame>
  );
}

/** The page at /app. Wallet and encryption code is large, so the frame shows while it loads. */
export function AppPage() {
  if (!deployment) return <Waiting>The contracts are not on BSC testnet yet, so there is nothing to trade here.</Waiting>;
  return (
    <Recover>
      <Suspense fallback={<Waiting>Opening the app. It needs JavaScript.</Waiting>}>
        <Desk deployment={deployment} />
      </Suspense>
    </Recover>
  );
}
