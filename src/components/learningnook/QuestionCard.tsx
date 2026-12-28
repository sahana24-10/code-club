import { useState, type ReactNode } from "react";
import { Check, X } from "lucide-react";
import type { QuizQuestion } from "../../data/learning";
import HighlightedCode from "../code/HighlightedCode";
import type { LanguageId } from "../../lib/execution/types";

interface RenderState {
  submitted: boolean;
  correct: boolean;
  /** Clear the answer so the student can try again. */
  retry: () => void;
}

interface Props {
  question: QuizQuestion;
  language: LanguageId;
  /** Called once per submitted answer. */
  onSubmit: (correct: boolean) => void;
  /** Renders the buttons that appear after submitting (Next, Try again...). */
  actions?: (state: RenderState) => ReactNode;
  heading?: string;
}

/** One multiple-choice question: select, submit, instant feedback and explanation. */
export default function QuestionCard({ question, language, onSubmit, actions, heading }: Props) {
  const [selected, setSelected] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const correct = selected === question.answer;
  const name = "q-" + question.id;

  const submit = () => {
    if (selected === null || submitted) return;
    setSubmitted(true);
    onSubmit(selected === question.answer);
  };
  const retry = () => {
    setSelected(null);
    setSubmitted(false);
  };

  return (
    <div className="ln-question">
      <fieldset>
        <legend>
          {heading && <span className="ln-q-heading">{heading}</span>}
          {question.question}
        </legend>
        {question.code && (
          <pre className="ln-code small" aria-label="Code for this question">
            <code>
              <HighlightedCode code={question.code} language={language} />
            </code>
          </pre>
        )}
        <div className="ln-options">
          {question.options.map((option, i) => {
            const isCorrect = submitted && i === question.answer;
            const isWrong = submitted && i === selected && i !== question.answer;
            return (
              <label
                key={i}
                className={"ln-option" + (isCorrect ? " correct" : "") + (isWrong ? " wrong" : "") + (selected === i ? " selected" : "")}
              >
                <input
                  type="radio"
                  name={name}
                  className="sr-only"
                  checked={selected === i}
                  disabled={submitted}
                  onChange={() => setSelected(i)}
                />
                <span className="ln-letter" aria-hidden="true">{String.fromCharCode(65 + i)}</span>
                <span className="ln-option-text">{option}</span>
                {isCorrect && (
                  <span className="ln-mark">
                    <Check size={18} aria-hidden="true" /> Correct
                  </span>
                )}
                {isWrong && (
                  <span className="ln-mark">
                    <X size={18} aria-hidden="true" /> Not quite
                  </span>
                )}
              </label>
            );
          })}
        </div>
      </fieldset>

      {!submitted ? (
        <button type="button" className="sp-btn sp-btn-primary" onClick={submit} disabled={selected === null}>
          Submit answer
        </button>
      ) : (
        <div className={"ln-feedback " + (correct ? "good" : "bad")} role="status">
          <strong>{correct ? "That's right!" : "Nice try! Keep going!"}</strong>
          <p>{question.explanation}</p>
          <div className="ln-feedback-actions">{actions?.({ submitted, correct, retry })}</div>
        </div>
      )}
    </div>
  );
}
