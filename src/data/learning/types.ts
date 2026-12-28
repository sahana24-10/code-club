import type { LanguageId } from "../../lib/execution/types";

export interface QuizQuestion {
  id: string;
  question: string;
  /** Optional code shown under the question. */
  code?: string;
  options: string[];
  /** Index of the correct option. */
  answer: number;
  explanation: string;
}

/** One worked example, in one language. */
export interface LessonExample {
  language: LanguageId;
  /** Tab label when a language has more than one example. */
  label?: string;
  code: string;
  /** Exactly what the program prints (checked by the tests against real interpreters). */
  output: string;
  /** True when the Visual Lab can step through it (Python / JavaScript only; checked by the tests). */
  visualize?: boolean;
}

/** The full teaching material used by Level 2 and Level 3 topics. */
export interface DeepContent {
  /** 1. Topic introduction. */
  intro: string;
  /** 2. What the concept means. */
  meaning: string;
  /** 3. Why it is useful. */
  why: string;
  /** 4-5. How it works, step by step. */
  how: string[];
  /** 6. Code examples. */
  examples: LessonExample[];
  /** 7. Example walkthrough. */
  walkthrough: string[];
  /** 8. Common mistakes. */
  mistakes: string[];
  /** 9. Time and space complexity. */
  complexity?: string;
  /** 10. Practice problems. */
  practice: { title: string; prompt: string; hint: string }[];
}

export interface Lesson {
  id: string;
  title: string;
  /** Simple explanation. */
  summary: string;
  /** Syntax / important ideas. */
  concepts: string[];
  code: string;
  output: string;
  /** Important notes. */
  notes: string[];
  /** Small knowledge check. */
  check: QuizQuestion;
  /** Present on Level 2 and Level 3 lessons. */
  deep?: DeepContent;
}

export type PathId = string;
export type Level = 1 | 2 | 3;

export interface LearningPath {
  id: PathId;
  /** 1 = Fundamentals, 2 = Intermediate, 3 = Advanced. */
  level: Level;
  title: string;
  description: string;
  language: LanguageId;
  badge: string;
  lessons: Lesson[];
  quiz: QuizQuestion[];
}
