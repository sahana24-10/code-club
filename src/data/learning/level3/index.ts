import type { LearningPath } from "../types";
import { complexityBitsPath, graphsPath } from "./graphsEtc";
import { greedyDpPath, recursionBacktrackingPath } from "./recursionDp";

export const LEVEL3_PATHS: LearningPath[] = [recursionBacktrackingPath, greedyDpPath, graphsPath, complexityBitsPath];
