import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

export interface ActionState {
  busy: boolean;
  /** Current step while busy, or the error from the last run. */
  message: string;
  failed: boolean;
  run: (task: (step: (label: string) => void) => Promise<void>) => void;
}

/** Runs one wallet or relayer flow at a time and refreshes chain reads when it ends. */
export function useAction(): ActionState {
  const queryClient = useQueryClient();
  const [state, setState] = useState({ busy: false, message: "", failed: false });

  function run(task: (step: (label: string) => void) => Promise<void>) {
    const step = (label: string) => setState({ busy: true, message: label, failed: false });
    step("Preparing");
    task(step)
      .then(() => setState({ busy: false, message: "Done", failed: false }))
      .catch((error: unknown) => {
        const text = error instanceof Error ? error.message.split("\n")[0] : "Something went wrong";
        setState({ busy: false, message: text ?? "Something went wrong", failed: true });
      })
      .finally(() => void queryClient.invalidateQueries());
  }

  return { ...state, run };
}
