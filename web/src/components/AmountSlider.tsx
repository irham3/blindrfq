import { money } from "../lib/sale";

interface Props {
  id: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}

export function AmountSlider({ id, min, max, step, value, onChange }: Props) {
  return (
    <input
      type="range"
      id={id}
      min={min}
      max={max}
      step={step}
      value={value}
      aria-valuetext={`${money(value)} tUSD`}
      style={{ "--p": `${((value - min) / (max - min)) * 100}%` }}
      onChange={(event) => onChange(event.target.valueAsNumber)}
    />
  );
}
