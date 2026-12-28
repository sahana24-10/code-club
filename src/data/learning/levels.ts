import type { Level } from "./types";

export const LEVELS: { id: Level; title: string; tag: string; blurb: string }[] = [
  { id: 1, title: "Fundamentals", tag: "Level 1", blurb: "Variables, decisions, loops, functions and lists. Start here." },
  { id: 2, title: "Intermediate", tag: "Level 2", blurb: "Problem-solving patterns, data structures, searching and sorting." },
  { id: 3, title: "Advanced", tag: "Level 3", blurb: "Backtracking, dynamic programming, graphs, bits and Big O." },
];
