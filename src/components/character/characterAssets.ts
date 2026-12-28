// Maps each interaction state to an artwork file that ALREADY exists in
// public/assets/characters/. Nothing here points at a file that isn't in the project.
//
// Every file used here is a transparent-background "-cutout" PNG. The ones that
// came with the project (idle, excited...) are used as-is; the extra cutouts were
// made from the project's own artwork by removing the picture backgrounds.

export type CharacterId = "blossom" | "bubbles" | "buttercup";

export type CharacterState =
  | "idle"
  | "happy"
  | "excited"
  | "thinking"
  | "confused"
  | "encouraging"
  | "celebrating"
  | "success"
  | "error";

export interface CharacterArt {
  src: string;
  cutout: boolean;
}

export interface CharacterProfile {
  name: string;
  role: string;
  art: Record<CharacterState, CharacterArt>;
}

const art = (folder: CharacterId, file: string): CharacterArt => ({
  src: `/assets/characters/${folder}/${file}.png`,
  cutout: file.endsWith("-cutout"),
});

export const characterProfiles: Record<CharacterId, CharacterProfile> = {
  blossom: {
    name: "Blossom",
    role: "your coding companion",
    art: {
      idle: art("blossom", "idle-cutout"),
      happy: art("blossom", "happy-cutout"),
      excited: art("blossom", "excited-cutout"),
      thinking: art("blossom", "thinking-cutout"),
      confused: art("blossom", "confused-cutout"),
      encouraging: art("blossom", "happy-cutout"),
      celebrating: art("blossom", "celebrating-cutout"),
      success: art("blossom", "excited-cutout"),
      error: art("blossom", "confused-cutout"),
    },
  },
  bubbles: {
    name: "Bubbles",
    role: "your visual guide",
    art: {
      idle: art("bubbles", "idle-cutout"),
      happy: art("bubbles", "happy-cutout"),
      excited: art("bubbles", "excited-cutout"),
      thinking: art("bubbles", "confused-cutout"),
      confused: art("bubbles", "confused-cutout"),
      encouraging: art("bubbles", "happy-cutout"),
      celebrating: art("bubbles", "celebrating-cutout"),
      success: art("bubbles", "amazed-cutout"),
      error: art("bubbles", "confused-cutout"),
    },
  },
  buttercup: {
    name: "Buttercup",
    role: "your learning companion",
    art: {
      idle: art("buttercup", "idle-cutout"),
      happy: art("buttercup", "confident-cutout"),
      excited: art("buttercup", "surprised-cutout"),
      thinking: art("buttercup", "annoyed-cutout"),
      confused: art("buttercup", "annoyed-cutout"),
      encouraging: art("buttercup", "confident-cutout"),
      celebrating: art("buttercup", "celebrating-cutout"),
      success: art("buttercup", "surprised-cutout"),
      error: art("buttercup", "annoyed-cutout"),
    },
  },
};
