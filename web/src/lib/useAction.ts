import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { explain } from "./explain";
import { subscribe } from "./sentStore";
import { refresh } from "./useReveal";

const FOR = { wallet: "Confirm it in your wallet", chain: "Waiting for BSC testnet to confirm it" } as const;

export type Step = (label: string, waitingFor?: keyof typeof FOR) => void;
type Task = (step: Step) => Promise<string>;

export interface ActionState {
  busy: boolean;
  waitingFor: keyof typeof FOR | undefined;
  /** Current step while busy, then what is now true, or why the last run failed. */
  message: string;
  failed: boolean;
  /** The task ends with the sentence that says what is now true. */
  run: (task: Task) => void;
}

/** What is running anywhere on the page. A form that was left and opened again looks idle, but its task goes on. */
let running: string | undefined;

const IDLE = { busy: false, waitingFor: undefined, message: "", failed: false };

/** Runs one wallet or relayer flow at a time and refreshes chain reads when it ends. */
export function useAction(): ActionState {
  const queryClient = useQueryClient();
  const [state, setState] = useState<Omit<ActionState, "run">>(IDLE);
  // An old refusal may be about a transaction that has been decided since.
  useEffect(() => subscribe(() => setState((now) => (now.failed ? IDLE : now))), []);

  function run(task: Task) {
    if (running) {
      setState({ ...IDLE, message: `Not started, because this is still running: ${running}`, failed: true });
      return;
    }
    const step: Step = (label, waitingFor) => {
      running = waitingFor ? `${label}. ${FOR[waitingFor]}` : label;
      setState({ busy: true, waitingFor, message: running, failed: false });
    };
    step("Checking");
    task(step)
      .then((message) => setState({ ...IDLE, message }))
      .catch((error: unknown) => setState({ ...IDLE, message: explain(error), failed: true }))
      .finally(() => {
        running = undefined;
        void refresh(queryClient);
      });
  }

  return { ...state, run };
}
