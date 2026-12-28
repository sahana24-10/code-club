import HighlightedCode from "../code/HighlightedCode";
import type { LanguageId } from "../../lib/execution/types";

interface Props {
  lines: string[];
  /** 0-based index of the highlighted line (-1 for none). */
  activeLine: number;
  language?: LanguageId;
}

/** The example program, with the line that is "running" highlighted. */
export default function VisualCodePanel({ lines, activeLine, language = "python" }: Props) {
  return (
    <ol className="vl-code" aria-label={`Code example (${language})`}>
      {lines.map((text, i) => (
        <li
          key={i}
          className={i === activeLine ? "active" : undefined}
          aria-current={i === activeLine ? "step" : undefined}
        >
          <span className="vl-ln" aria-hidden="true">{i + 1}</span>
          <code>
            {text === "" ? " " : <HighlightedCode code={text} language={language} />}
          </code>
        </li>
      ))}
    </ol>
  );
}
