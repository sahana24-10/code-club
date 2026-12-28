import type { ValView } from "../../lib/trace/types";

interface ListProps {
  items: ValView[];
  more: number;
  /** Indices read or written in this step. */
  touched?: number[];
  /** Indices whose value changed since the previous step. */
  changed?: number[];
  /** Position markers: index -> variable names that currently point there. */
  pointers?: Map<number, string[]>;
  bars?: boolean;
}

function Primitive({ v }: { v: Extract<ValView, { text: string }> }) {
  return <span className={"tv-prim " + v.k}>{v.text}</span>;
}

/** An array shown as numbered cells (or as bars), with index markers. */
export function ListView({ items, more, touched = [], changed = [], pointers, bars }: ListProps) {
  if (bars) {
    const nums = items.map((x) => (x.k === "num" ? Number(x.text) : NaN));
    const max = Math.max(1, ...nums.filter((n) => !Number.isNaN(n)).map(Math.abs));
    return (
      <ol className="tv-bars" aria-label="Array as bars">
        {items.map((x, i) => (
          <li key={i} className={(touched.includes(i) ? "touched " : "") + (changed.includes(i) ? "changed" : "")}>
            <span className="tv-bar" style={{ height: `${Math.max(8, (Math.abs(nums[i]) / max) * 100)}%` }} />
            <span className="tv-bar-num">{x.k === "num" || x.k === "str" ? x.text : "…"}</span>
            <span className="tv-idx">{i}</span>
            {pointers?.get(i) && <span className="tv-ptr">{pointers.get(i)!.join(", ")}</span>}
          </li>
        ))}
      </ol>
    );
  }
  return (
    <ol className="tv-cells" aria-label="List items">
      {items.map((x, i) => (
        <li key={i} className={(touched.includes(i) ? "touched " : "") + (changed.includes(i) ? "changed" : "")}>
          <span className="tv-cell" key={x.k === "list" || x.k === "obj" ? i : x.k + ":" + (x as { text?: string }).text}>
            <ValueView value={x} compact />
          </span>
          <span className="tv-idx">{i}</span>
          {pointers?.get(i) && <span className="tv-ptr">{pointers.get(i)!.join(", ")}</span>}
        </li>
      ))}
      {more > 0 && <li className="tv-more">+{more} more</li>}
      {items.length === 0 && <li className="tv-empty">empty list</li>}
    </ol>
  );
}

/** Follows `next` links so linked lists look like chains of boxes. */
function chainOf(v: Extract<ValView, { k: "obj" }>): Extract<ValView, { k: "obj" }>[] | null {
  if (!v.entries.some(([k, x]) => k.replace(/['"]/g, "") === "next" && (x.k === "none" || x.k === "obj" || x.k === "ref"))) return null;
  const out: Extract<ValView, { k: "obj" }>[] = [];
  let cur: ValView | undefined = v;
  while (cur && cur.k === "obj" && out.length < 8) {
    out.push(cur);
    cur = cur.entries.find(([k]) => k.replace(/['"]/g, "") === "next")?.[1];
  }
  return out;
}

export default function ValueView({ value, compact = false }: { value: ValView; compact?: boolean }) {
  switch (value.k) {
    case "list":
      return compact ? <span className="tv-prim other">{`[${value.items.length}${value.more ? "+" : ""} items]`}</span> : <ListView items={value.items} more={value.more} />;
    case "obj": {
      const chain = !compact ? chainOf(value) : null;
      if (chain && chain.length > 1) {
        return (
          <ul className="tv-chain" aria-label="Linked nodes">
            {chain.map((node, i) => (
              <li key={i}>
                <span className="tv-node">
                  {node.entries
                    .filter(([k]) => k.replace(/['"]/g, "") !== "next")
                    .map(([k, x]) => (
                      <span key={k}>
                        <i>{k.replace(/['"]/g, "")}</i> <ValueView value={x} compact />
                      </span>
                    ))}
                </span>
                <span className="tv-arrow" aria-hidden="true">
                  {i < chain.length - 1 ? "→" : "→ None"}
                </span>
              </li>
            ))}
          </ul>
        );
      }
      if (compact) return <span className="tv-prim other">{`{${value.entries.length} keys}`}</span>;
      return (
        <dl className="tv-dict">
          {value.entries.map(([k, x]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>
                <ValueView value={x} compact />
              </dd>
            </div>
          ))}
          {value.more > 0 && <div className="tv-more">+{value.more} more</div>}
          {value.entries.length === 0 && <div className="tv-empty">empty</div>}
        </dl>
      );
    }
    case "ref":
      return <span className="tv-prim other">{value.text}</span>;
    default:
      return <Primitive v={value} />;
  }
}
