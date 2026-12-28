import type { CSSProperties, ReactNode } from "react";
import { Check } from "lucide-react";

export interface Chip<T extends string> {
  value: T;
  icon: ReactNode;
}

const TONES = ["#e99ab1", "#8fc9e8", "#a9ca94"];

/** Multi-select chips. Each is a real checkbox underneath, so keyboard and screen readers work. */
export default function ChipSelect<T extends string>({ options, selected, onToggle, legend }: { options: Chip<T>[]; selected: T[]; onToggle: (value: T) => void; legend: string }) {
  return (
    <fieldset className="pg-chips">
      <legend className="sr-only">{legend}</legend>
      {options.map((o, i) => {
        const on = selected.includes(o.value);
        return (
          <label key={o.value} className={"pg-chip" + (on ? " on" : "")} style={{ "--tone": TONES[i % 3] } as CSSProperties}>
            <input type="checkbox" className="sr-only" checked={on} onChange={() => onToggle(o.value)} />
            <span className="pg-chip-icon" aria-hidden="true">{o.icon}</span>
            <span className="pg-chip-text">{o.value}</span>
            <span className="pg-chip-check" aria-hidden="true">
              <Check size={15} strokeWidth={3} />
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}

/** Adds or removes one value (pure helper, easy to test). */
export function toggleValue<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}
