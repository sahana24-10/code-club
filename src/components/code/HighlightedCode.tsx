import { useMemo } from "react";
import type { LanguageId } from "../../lib/execution/types";
import { highlight } from "../../lib/highlight";

/** Renders code as coloured <span>s. Used by the editor, lessons and Visual Lab. */
export default function HighlightedCode({
  code,
  language,
}: {
  code: string;
  language: LanguageId;
}) {
  const tokens = useMemo(() => highlight(code, language), [code, language]);
  return (
    <>
      {tokens.map((token, i) =>
        token.type === "plain" ? (
          token.text
        ) : (
          <span key={i} className={"tok-" + token.type}>
            {token.text}
          </span>
        ),
      )}
    </>
  );
}
