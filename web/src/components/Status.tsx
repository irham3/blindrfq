import type { ActionState } from "../lib/useAction";
import { Slow } from "./Slow";

export function Status({ action }: { action: ActionState }) {
  return (
    <p className={action.failed ? "status failed" : "status"} role="status">
      {action.message} {action.busy && <Slow key={action.message} wallet={action.waitingFor === "wallet"} />}
    </p>
  );
}
