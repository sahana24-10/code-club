import Doodle, { type DoodleName } from "./Doodles";

export interface Floater {
  name: DoodleName;
  color: string;
  size?: number;
  top: string;
  left?: string;
  right?: string;
  delay?: number;
}

/** A handful of gently floating decorations placed around a section. */
export default function FloatingDoodles({ items }: { items: Floater[] }) {
  return (
    <div className="pg-floaters" aria-hidden="true">
      {items.map((f, i) => (
        <span key={i} className="pg-floater" style={{ top: f.top, left: f.left, right: f.right, animationDelay: `${f.delay ?? i * 0.7}s` }}>
          <Doodle name={f.name} color={f.color} size={f.size ?? 26} />
        </span>
      ))}
    </div>
  );
}
