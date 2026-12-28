import type { LanguageId } from "../../lib/execution/types";
import type { DeepContent, Lesson, LessonExample, QuizQuestion } from "./types";

// Small builders that keep the lesson files short and readable.
// The "output" of every example is checked by running the code with real interpreters
// (see PHASE4.md → Tests), so it is always what the program really prints.

const ex = (language: LanguageId, label: string) => (code: string, output: string, visualize = language === "python" || language === "javascript"): LessonExample => ({ language, code, output, visualize, ...(label ? { label } : {}) } as LessonExample);
export const py = (code: string, output: string, label?: string, visualize?: boolean) => ({ ...ex("python", label ?? "")(code, output, visualize) });
export const js = (code: string, output: string, label?: string, visualize?: boolean) => ({ ...ex("javascript", label ?? "")(code, output, visualize) });
export const c = (code: string, output: string, label?: string) => ({ ...ex("c", label ?? "")(code, output, false) });
export const cpp = (code: string, output: string, label?: string) => ({ ...ex("cpp", label ?? "")(code, output, false) });

export interface DeepInput extends DeepContent {
  id: string;
  title: string;
  check: QuizQuestion;
}

/** Builds a lesson. The older fields are filled in from the rich content so every lesson has the same shape. */
export function deepLesson(d: DeepInput): Lesson {
  const { id, title, check, ...deep } = d;
  return {
    id,
    title,
    summary: d.intro,
    concepts: d.how.slice(0, 3),
    code: d.examples[0].code,
    output: d.examples[0].output,
    notes: d.mistakes.slice(0, 2),
    check,
    deep,
  };
}

// A tiny seeded random generator: the same question id always gives the same option order,
// so a question looks identical every time it is shown, but the right answer is not always "A".
function seeded(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** Builds a question. Write the CORRECT option at `answer`; the display order is shuffled (stably) here. */
export const q = (id: string, question: string, options: string[], answer: number, explanation: string, code?: string): QuizQuestion => {
  const rand = seeded(id);
  const order = options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { id, question, options: order.map((i) => options[i]), answer: order.indexOf(answer), explanation, ...(code ? { code } : {}) };
};
