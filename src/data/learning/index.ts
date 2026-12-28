import { cPath } from "./c";
import { javascriptPath } from "./javascript";
import { pythonPath } from "./python";
import { LEVEL2_PATHS } from "./level2";
import { LEVEL3_PATHS } from "./level3";
import type { LearningPath } from "./types";

export type { LearningPath, Lesson, PathId, QuizQuestion, Level, DeepContent, LessonExample } from "./types";
export { LEVELS } from "./levels";

export const LEARNING_PATHS: LearningPath[] = [pythonPath, cPath, javascriptPath, ...LEVEL2_PATHS, ...LEVEL3_PATHS];

export const findPath = (id: string | undefined): LearningPath | undefined =>
  LEARNING_PATHS.find((p) => p.id === id);

export const pathsOfLevel = (level: number): LearningPath[] => LEARNING_PATHS.filter((p) => p.level === level);

export const lessonKey = (pathId: string, lessonId: string) => `${pathId}/${lessonId}`;
