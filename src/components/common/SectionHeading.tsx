import type { ReactNode } from "react";

interface Props {
  eyebrow?: string;
  title: string;
  id?: string;
  children?: ReactNode;
  align?: "left" | "center";
  level?: 1 | 2;
}

/** The label + bold heading + intro used by every section of the new pages. */
export default function SectionHeading({ eyebrow, title, id, children, align = "center", level = 2 }: Props) {
  const Tag = level === 1 ? "h1" : "h2";
  return (
    <header className={"pg-heading " + align}>
      {eyebrow && <span className="pg-eyebrow">{eyebrow}</span>}
      <Tag id={id}>{title}</Tag>
      {children && <p>{children}</p>}
    </header>
  );
}
