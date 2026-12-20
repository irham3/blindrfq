import type { ActionState } from "../lib/useAction";

export function Status({ action }: { action: ActionState }) {
  return (
    <p className={action.failed ? "status failed" : "status"} role="status">
      {action.message}
    </p>
  );
}
