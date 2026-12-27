import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { explain } from "./explain";

export interface ActionState {
  busy: boolean;
  /** Current step while busy, or the error from the last run. */
  message: string;
  failed: boolean;
  /** The task ends with the sentence that says what is now true. */
  run: (task: (step: (label: string) => void) => Promise<string>) => void;
}

/** Runs one wallet or relayer flow at a time and refreshes chain reads when it ends. */
export function useAction(): ActionState {
  const queryClient = useQueryClient();
  const [state, setState] = useState({ busy: false, message: "", failed: false });

  function run(task: (step: (label: string) => void) => Promise<string>) {
    const step = (label: string) => setState({ busy: true, message: label, failed: false });
    step("Preparing");
    task(step)
      .then((message) => setState({ busy: false, message, failed: false }))
      .catch((error: unknown) => setState({ busy: false, message: explain(error), failed: true }))
      .finally(() => void queryClient.invalidateQueries());
  }

  return { ...state, run };
}
