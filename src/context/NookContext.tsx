import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useCharacter, type CharacterController } from "../components/character/useCharacter";
import { lessonKey } from "../data/learning";
import {
  findNewAchievements,
  loadProgress,
  saveProgress,
  type Achievement,
  type Progress,
} from "../lib/progress";

interface NookValue {
  progress: Progress;
  /** Buttercup's current reaction. */
  buttercup: CharacterController;
  /** The achievement banner currently on screen, if any. */
  toast: Achievement | null;
  dismissToast: () => void;
  /** Returns the achievements that unlocked because of this change. */
  completeLesson: (pathId: string, lessonId: string) => Achievement[];
  recordQuiz: (pathId: string, score: number, total: number) => Achievement[];
  /** Remembers the lesson the student opened last. */
  markVisited: (pathId: string, lessonId: string) => void;
  resetProgress: () => void;
}

const NookContext = createContext<NookValue | null>(null);

export function NookProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress>(loadProgress);
  const latest = useRef(progress); // always the newest value, even between renders
  const buttercup = useCharacter();
  const [toast, setToast] = useState<Achievement | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const showToast = useCallback((achievement: Achievement) => {
    window.clearTimeout(toastTimer.current);
    setToast(achievement);
    toastTimer.current = window.setTimeout(() => setToast(null), 6000);
  }, []);

  const commit = useCallback(
    (change: (current: Progress) => Progress): Achievement[] => {
      let next = change(latest.current);
      const unlocked = findNewAchievements(next);
      if (unlocked.length > 0) {
        const stamp = new Date().toISOString();
        const achievements = { ...next.achievements };
        unlocked.forEach((a) => (achievements[a.id] = stamp));
        next = { ...next, achievements };
        showToast(unlocked[unlocked.length - 1]);
      }
      latest.current = next;
      setProgress(next);
      saveProgress(next);
      return unlocked;
    },
    [showToast],
  );

  const completeLesson = useCallback(
    (pathId: string, lessonId: string) =>
      commit((p) => ({
        ...p,
        completedLessons: { ...p.completedLessons, [lessonKey(pathId, lessonId)]: true },
      })),
    [commit],
  );

  const recordQuiz = useCallback(
    (pathId: string, score: number, total: number) =>
      commit((p) => {
        const best = p.quizBest[pathId];
        const better = !best || score > best.score;
        return better ? { ...p, quizBest: { ...p.quizBest, [pathId]: { score, total } } } : p;
      }),
    [commit],
  );

  const markVisited = useCallback((pathId: string, lessonId: string) => {
    const last = latest.current.lastLesson;
    if (last && last.pathId === pathId && last.lessonId === lessonId) return;
    const next = { ...latest.current, lastLesson: { pathId, lessonId } };
    latest.current = next;
    setProgress(next);
    saveProgress(next);
  }, []);

  const resetProgress = useCallback(() => {
    const empty = { completedLessons: {}, quizBest: {}, achievements: {} };
    latest.current = empty;
    setProgress(empty);
    saveProgress(empty);
    setToast(null);
  }, []);

  const value = useMemo<NookValue>(
    () => ({
      progress,
      buttercup,
      toast,
      dismissToast: () => setToast(null),
      completeLesson,
      recordQuiz,
      markVisited,
      resetProgress,
    }),
    [progress, buttercup, toast, completeLesson, recordQuiz, markVisited, resetProgress],
  );

  return <NookContext.Provider value={value}>{children}</NookContext.Provider>;
}

export function useNook(): NookValue {
  const value = useContext(NookContext);
  if (!value) throw new Error("useNook must be used inside <NookProvider>.");
  return value;
}
