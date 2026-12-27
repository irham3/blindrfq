import type { NextStep } from "../lib/useNextStep";
import { CopyButton } from "./CopyButton";

/** Says what is missing next to the button that fixes it. */
export function NextStepBar({ step }: { step: NextStep }) {
  return (
    <div className="next-step">
      {typeof step.go === "string" ? (
        <a className="btn white" href={step.go} target="_blank" rel="noreferrer">
          {step.label}
        </a>
      ) : (
        <button type="button" className="btn white" onClick={step.go} disabled={step.busy}>
          {step.label}
        </button>
      )}
      {step.after && (
        <button type="button" className="btn dark" onClick={step.after.go}>
          {step.after.label}
        </button>
      )}
      {step.copy && <CopyButton text={step.copy} label="Copy the message" />}
      <p role="status">
        {step.missing}
        {step.more && (
          <>
            {" "}
            <a href={step.more.href}>{step.more.label}</a>
          </>
        )}
      </p>
    </div>
  );
}
