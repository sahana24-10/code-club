export const spaces = [
  {
    id: "code-corner",
    name: "Code Corner",
    character: "Blossom",
    color: "#e99ab1",
    tint: "#fff0f4",
    eyebrow: "WRITE. RUN. REPEAT.",
    description: "Big ideas start with a little code.",
    detail:
      "Your future workspace for trying things, making mistakes and figuring it out.",
    image: "/assets/characters/blossom/idle-cutout.png",
    reaction: "/assets/characters/blossom/excited-cutout.png",
    symbol: "01",
  },
  {
    id: "visual-lab",
    name: "Visual Lab",
    character: "Bubbles",
    color: "#8fc9e8",
    tint: "#eef8fd",
    eyebrow: "SEE THE AHA MOMENT.",
    description: "Make the invisible make sense.",
    detail:
      "A space to slow code down and see what happens, one step at a time.",
    image: "/assets/characters/bubbles/happy-cutout.png",
    reaction: "/assets/characters/bubbles/excited-cutout.png",
    symbol: "02",
  },
  {
    id: "learning-nook",
    name: "Learning Nook",
    character: "Buttercup",
    color: "#a9ca94",
    tint: "#f1f6ed",
    eyebrow: "SMALL STEPS. REAL SKILLS.",
    description: "A little practice goes a long way.",
    detail:
      "Bite-sized lessons and challenges will help you build confidence at your own pace.",
    image: "/assets/characters/buttercup/idle-cutout.png",
    reaction: "/assets/characters/buttercup/celebrating-cutout.png",
    symbol: "03",
  },
] as const;
export type Space = (typeof spaces)[number];
