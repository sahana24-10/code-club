import { LANGUAGE_LIST } from "../../data/codeCorner";
import type { LanguageId } from "../../lib/execution/types";

interface Props {
  value: LanguageId;
  onChange: (language: LanguageId) => void;
  /** Small labels such as "sign in" shown on languages that can't run right now. */
  marks?: Partial<Record<LanguageId, string>>;
}

/** Radio buttons styled as pills, so arrow keys and screen readers work natively. */
export default function LanguageSelector({ value, onChange, marks = {} }: Props) {
  return (
    <fieldset className="cc-languages">
      <legend className="sr-only">Programming language</legend>
      {LANGUAGE_LIST.map((language) => {
        return (
          <label key={language.id} className="cc-language">
            <input
              type="radio"
              name="language"
              className="sr-only"
              checked={value === language.id}
              onChange={() => onChange(language.id)}
            />
            <span className="cc-language-pill">
              <b aria-hidden="true">{language.short}</b>
              {language.label}
              {marks[language.id] && <small>{marks[language.id]}</small>}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
