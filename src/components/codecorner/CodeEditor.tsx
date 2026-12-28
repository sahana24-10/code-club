import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type UIEvent,
} from "react";
import type { CSSProperties } from "react";
import HighlightedCode from "../code/HighlightedCode";
import type { LanguageId } from "../../lib/execution/types";

interface Props {
  value: string;
  language: LanguageId;
  /** One level of indentation, e.g. four spaces. */
  indent: string;
  onChange: (value: string) => void;
  onRun?: () => void;
  label: string;
}

const lineStartOf = (text: string, pos: number) => text.lastIndexOf("\n", pos - 1) + 1;

/**
 * A real, editable code editor built from a <textarea> (so typing, selection,
 * undo and mobile keyboards behave natively) with a coloured copy of the code
 * drawn underneath. Features: syntax colours, line numbers, active-line
 * highlight, Tab / Shift+Tab indent, auto-indent on Enter, Ctrl/Cmd+Enter to run.
 * Accessibility: press Escape, then Tab, to move focus out of the editor.
 */
export default function CodeEditor({
  value,
  language,
  indent,
  onChange,
  onRun,
  label,
}: Props) {
  const textarea = useRef<HTMLTextAreaElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const gutter = useRef<HTMLDivElement>(null);
  const pendingSelection = useRef<[number, number] | null>(null);
  const tabEscapes = useRef(false);
  const [cursor, setCursor] = useState(0);

  const lineCount = useMemo(() => value.split("\n").length, [value]);
  const activeLine = useMemo(
    () => value.slice(0, cursor).split("\n").length,
    [value, cursor],
  );

  // After we change the text ourselves, restore the caret/selection.
  useLayoutEffect(() => {
    const pending = pendingSelection.current;
    if (pending && textarea.current) {
      textarea.current.setSelectionRange(pending[0], pending[1]);
      setCursor(pending[0]);
      pendingSelection.current = null;
    }
  }, [value]);

  const edit = (next: string, start: number, end = start) => {
    pendingSelection.current = [start, end];
    onChange(next);
  };

  const handleScroll = (e: UIEvent<HTMLTextAreaElement>) => {
    const { scrollTop, scrollLeft } = e.currentTarget;
    if (layer.current)
      layer.current.style.transform = `translate(${-scrollLeft}px, ${-scrollTop}px)`;
    if (gutter.current) gutter.current.style.transform = `translateY(${-scrollTop}px)`;
  };

  const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    onChange(e.target.value);
    setCursor(e.target.selectionStart);
  };

  const changeIndent = (outdent: boolean) => {
    const el = textarea.current;
    if (!el) return;
    const { selectionStart: start, selectionEnd: end } = el;

    if (!outdent && start === end) {
      edit(value.slice(0, start) + indent + value.slice(end), start + indent.length);
      return;
    }
    const from = lineStartOf(value, start);
    const block = value.slice(from, end);
    const lines = block.split("\n");
    let firstDelta = 0;
    let total = 0;
    const changed = lines.map((line, i) => {
      let delta: number;
      let next: string;
      if (outdent) {
        const m = /^(\t| {1,4})/.exec(line);
        const removed = m ? Math.min(m[0].length, indent.length) : 0;
        next = line.slice(removed);
        delta = -removed;
      } else {
        next = indent + line;
        delta = indent.length;
      }
      if (i === 0) firstDelta = delta;
      total += delta;
      return next;
    });
    edit(
      value.slice(0, from) + changed.join("\n") + value.slice(end),
      Math.max(from, start + firstDelta),
      end + total,
    );
  };

  const handleEnter = () => {
    const el = textarea.current;
    if (!el) return;
    const { selectionStart: start, selectionEnd: end } = el;
    const from = lineStartOf(value, start);
    const before = value.slice(from, start);
    const base = /^[ \t]*/.exec(before)?.[0] ?? "";
    const trimmed = before.trimEnd();
    const opens =
      language === "python" ? trimmed.endsWith(":") : trimmed.endsWith("{");
    const extra = opens ? indent : "";
    const closesNext = language !== "python" && opens && value[end] === "}";
    const insert = "\n" + base + extra + (closesNext ? "\n" + base : "");
    const caret = start + 1 + base.length + extra.length;
    edit(value.slice(0, start) + insert + value.slice(end), caret);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return;
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      onRun?.();
      return;
    }
    if (e.key === "Escape") {
      tabEscapes.current = true;
      return;
    }
    if (e.key === "Tab") {
      if (tabEscapes.current) return; // let focus leave the editor
      e.preventDefault();
      changeIndent(e.shiftKey);
      return;
    }
    tabEscapes.current = false;
    if (e.key === "Enter" && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      handleEnter();
    }
  };

  const numbers = useMemo(
    () => Array.from({ length: lineCount }, (_, i) => i + 1),
    [lineCount],
  );

  return (
    <div className="ed" style={{ "--active": activeLine - 1 } as CSSProperties}>
      <div className="ed-gutter" aria-hidden="true">
        <div className="ed-gutter-inner" ref={gutter}>
          {numbers.map((n) => (
            <div key={n} className={n === activeLine ? "ed-num active" : "ed-num"}>
              {n}
            </div>
          ))}
        </div>
      </div>
      <div className="ed-body">
        <div className="ed-layer" ref={layer} aria-hidden="true">
          <div className="ed-active-line" />
          <pre className="ed-code">
            <code>
              <HighlightedCode code={value} language={language} />
            </code>
            {"\n "}
          </pre>
        </div>
        <textarea
          ref={textarea}
          className="ed-input"
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onKeyUp={(e) => setCursor(e.currentTarget.selectionStart)}
          onClick={(e) => setCursor(e.currentTarget.selectionStart)}
          onSelect={(e) => setCursor(e.currentTarget.selectionStart)}
          onScroll={handleScroll}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          wrap="off"
          aria-label={label}
          aria-describedby="ed-help"
        />
      </div>
      <p id="ed-help" className="sr-only">
        Press Tab to indent. To move focus out of the editor, press Escape and
        then Tab. Press Control or Command plus Enter to run your code.
      </p>
    </div>
  );
}
