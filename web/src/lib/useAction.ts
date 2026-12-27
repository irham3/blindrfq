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

const IDLE = { busy: false, waitingFor: undefined, message: "", failed: false };

/** Runs one wallet or relayer flow at a time and refreshes chain reads when it ends. */
export function useAction(): ActionState {
  const queryClient = useQueryClient();
  const [state, setState] = useState<Omit<ActionState, "run">>(IDLE);
  // An old refusal may be about a transaction that has been decided since.
  useEffect(() => subscribe(() => setState((now) => (now.failed ? IDLE : now))), []);

  function run(task: Task) {
    const step: Step = (label, waitingFor) =>
      setState({ busy: true, waitingFor, message: waitingFor ? `${label}. ${FOR[waitingFor]}` : label, failed: false });
    step("Checking");
    task(step)
      .then((message) => setState({ ...IDLE, message }))
      .catch((error: unknown) => setState({ ...IDLE, message: explain(error), failed: true }))
      .finally(() => void refresh(queryClient));
  }

  return { ...state, run };
}
