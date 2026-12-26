import { useId } from "react";

interface Option<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  label: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  light?: boolean;
}

/** One choice out of a few, as native radio buttons with a plate that slides to the chosen one. */
export function Choice<T extends string>({ label, options, value, onChange, light = false }: Props<T>) {
  const name = useId();
  const index = options.findIndex((option) => option.value === value);
  const position = { "--n": options.length, "--x": index, "--x2": index % 2, "--y2": Math.floor(index / 2) };
  return (
    <div className={`choice${light ? " light" : ""}${options.length > 3 ? " many" : ""}`} role="radiogroup" aria-label={label} style={position}>
      <i aria-hidden="true" />
      {options.map((option) => (
        <label key={option.value}>
          <input type="radio" name={name} value={option.value} checked={option.value === value} onChange={() => onChange(option.value)} />
          <span>{option.label}</span>
        </label>
      ))}
    </div>
  );
}
