// The three companions and the expression artwork that already exists in
// public/assets/characters/ (transparent "-cutout" files only).
// Nothing here points at a file that is not in the project.

export type CompanionId = "blossom" | "bubbles" | "buttercup";

export interface Companion {
  id: CompanionId;
  name: string;
  /** Short role used on the About page. */
  role: string;
  /** Brand colour (same values as src/data/spaces.ts). */
  color: string;
  /** Darker shade that passes contrast for text on white / tint. */
  deep: string;
  tint: string;
  /** Expression name -> image path. */
  art: Record<string, string>;
}

const img = (folder: CompanionId, file: string) => `/assets/characters/${folder}/${file}.png`;

export const COMPANIONS: Record<CompanionId, Companion> = {
  blossom: {
    id: "blossom",
    name: "Blossom",
    role: "The Guide",
    color: "#e99ab1",
    deep: "#b8456b",
    tint: "#fff0f4",
    art: {
      idle: img("blossom", "idle-cutout"),
      happy: img("blossom", "happy-cutout"),
      excited: img("blossom", "excited-cutout"),
      thinking: img("blossom", "thinking-cutout"),
      confused: img("blossom", "confused-cutout"),
      celebrating: img("blossom", "celebrating-cutout"),
    },
  },
  bubbles: {
    id: "bubbles",
    name: "Bubbles",
    role: "The Creative Mind",
    color: "#8fc9e8",
    deep: "#27709c",
    tint: "#eef8fd",
    art: {
      idle: img("bubbles", "idle-cutout"),
      happy: img("bubbles", "happy-cutout"),
      excited: img("bubbles", "excited-cutout"),
      confused: img("bubbles", "confused-cutout"),
      amazed: img("bubbles", "amazed-cutout"),
      celebrating: img("bubbles", "celebrating-cutout"),
    },
  },
  buttercup: {
    id: "buttercup",
    name: "Buttercup",
    role: "The Problem Solver",
    color: "#a9ca94",
    deep: "#3b7a37",
    tint: "#f1f6ed",
    art: {
      idle: img("buttercup", "idle-cutout"),
      confident: img("buttercup", "confident-cutout"),
      surprised: img("buttercup", "surprised-cutout"),
      annoyed: img("buttercup", "annoyed-cutout"),
      celebrating: img("buttercup", "celebrating-cutout"),
    },
  },
};

export const COMPANION_LIST: Companion[] = [COMPANIONS.blossom, COMPANIONS.bubbles, COMPANIONS.buttercup];

/** Image path for a companion's expression (falls back to "idle"). */
export function artFor(id: CompanionId, expression: string): string {
  const c = COMPANIONS[id];
  return c.art[expression] ?? c.art.idle;
}
