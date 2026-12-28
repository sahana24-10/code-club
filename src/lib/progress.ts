import { LEARNING_PATHS, lessonKey, type LearningPath } from "../data/learning";
import { loadJson, saveJson } from "./storage";

// Learning progress lives in this browser's localStorage. It needs NO database
// tables and does not touch Supabase authentication.

export const PROGRESS_KEY = "code-club:learning-progress:v1";

export interface QuizBest {
  score: number;
  total: number;
}

export interface Progress {
  /** "pathId/lessonId" -> true */
  completedLessons: Record<string, boolean>;
  quizBest: Record<string, QuizBest>;
  /** achievement id -> ISO date unlocked */
  achievements: Record<string, string>;
  /** The lesson the student opened most recently (used for "Continue where you left off"). */
  lastLesson?: { pathId: string; lessonId: string };
}

export const emptyProgress = (): Progress => ({
  completedLessons: {},
  quizBest: {},
  achievements: {},
});

export function loadProgress(): Progress {
  const raw = loadJson<Partial<Progress>>(PROGRESS_KEY, {});
  return {
    completedLessons: raw.completedLessons ?? {},
    quizBest: raw.quizBest ?? {},
    achievements: raw.achievements ?? {},
    lastLesson: raw.lastLesson && typeof raw.lastLesson.pathId === "string" && typeof raw.lastLesson.lessonId === "string" ? raw.lastLesson : undefined,
  };
}

export const saveProgress = (progress: Progress) => saveJson(PROGRESS_KEY, progress);

export const countCompleted = (progress: Progress) =>
  Object.values(progress.completedLessons).filter(Boolean).length;

export const completedInLevel = (progress: Progress, level: number): number =>
  LEARNING_PATHS.filter((p) => p.level === level).reduce((n, p) => n + p.lessons.filter((l) => progress.completedLessons[lessonKey(p.id, l.id)]).length, 0);

export function levelProgress(level: number, progress: Progress) {
  const paths = LEARNING_PATHS.filter((p) => p.level === level);
  const total = paths.reduce((n, p) => n + p.lessons.length, 0);
  const done = completedInLevel(progress, level);
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}

export function pathProgress(path: LearningPath, progress: Progress) {
  const done = path.lessons.filter((l) => progress.completedLessons[lessonKey(path.id, l.id)]).length;
  const total = path.lessons.length;
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}

/** The first lesson in the path that has not been completed (or the first lesson). */
export function nextLessonId(path: LearningPath, progress: Progress): string {
  const next = path.lessons.find((l) => !progress.completedLessons[lessonKey(path.id, l.id)]);
  return (next ?? path.lessons[0]).id;
}

// ------------------------------------------------------------- achievements

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: (progress: Progress) => boolean;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: "first-step", title: "First Step", description: "Complete your first lesson.", unlocked: (p) => countCompleted(p) >= 1 },
  { id: "curious-mind", title: "Curious Mind", description: "Complete three lessons.", unlocked: (p) => countCompleted(p) >= 3 },
  { id: "getting-stronger", title: "Getting Stronger", description: "Complete five lessons.", unlocked: (p) => countCompleted(p) >= 5 },
  { id: "quiz-star", title: "Quiz Star", description: "Get a perfect quiz score.", unlocked: (p) => Object.values(p.quizBest).some((q) => q.total > 0 && q.score === q.total) },
  { id: "pattern-spotter", title: "Pattern Spotter", description: "Complete three Level 2 (Intermediate) lessons.", unlocked: (p) => completedInLevel(p, 2) >= 3 },
  { id: "sorting-star", title: "Sorting Star", description: "Complete every lesson in Searching, Sorting & Recursion.", unlocked: (p) => { const path = LEARNING_PATHS.find((x) => x.id === "algorithms"); return !!path && pathProgress(path, p).percent === 100; } },
  { id: "deep-diver", title: "Deep Diver", description: "Complete a Level 3 (Advanced) lesson.", unlocked: (p) => completedInLevel(p, 3) >= 1 },
  { id: "path-finisher", title: "Path Finisher", description: "Complete every lesson in a learning path.", unlocked: (p) => LEARNING_PATHS.some((path) => pathProgress(path, p).percent === 100) },
];

/** Achievements whose conditions are now met but that are not yet saved as unlocked. */
export function findNewAchievements(progress: Progress): Achievement[] {
  return ACHIEVEMENTS.filter((a) => !progress.achievements[a.id] && a.unlocked(progress));
}
