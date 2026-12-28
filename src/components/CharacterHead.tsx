import type { Space } from "../data/spaces";
// Masks follow the supplied artwork's head silhouette. Images retain their original
// aspect ratio; the viewport hides the torso, arms and unused transparent margin.
const masks = {
  "code-corner": {
    src: "/assets/characters/blossom/idle-cutout.png",
    width: 411,
    top: 0,
    bottom: 516,
    clip: "polygon(0% 0%,100% 0%,100% 61%,91% 65%,78% 68.5%,62% 71%,45% 71.5%,27% 69%,12% 64%,0% 57%)",
  },
  "visual-lab": {
    src: "/assets/characters/bubbles/excited-cutout.png",
    width: 397,
    top: 0,
    bottom: 281,
    clip: "polygon(0% 0%,100% 0%,100% 33%,79% 34%,74% 37%,66% 42%,58% 48%,51% 54.5%,38% 53%,24% 49%,10% 41%,0% 30%)",
  },
  "learning-nook": {
    src: "/assets/characters/buttercup/idle-cutout.png",
    width: 530,
    top: 98,
    bottom: 465,
    clip: "polygon(0% 25.5%,6.6% 24.8%,15.1% 20.4%,26.4% 16.7%,37.7% 14.3%,56.6% 14.3%,71.7% 17.5%,75.5% 21.1%,76.4% 16.9%,80.2% 20.4%,81.1% 24.7%,85.8% 36.4%,90.6% 40.8%,100% 41.6%,94.3% 49.5%,88.7% 56.8%,77.4% 62.9%,64.2% 66.5%,50.9% 67.7%,37.7% 66.2%,24.5% 62.6%,13.2% 56%,5.7% 46.6%,0% 37.8%)",
  },
} as const;
export default function CharacterHead({ space }: { space: Space }) {
  const mask = masks[space.id];
  return (
    <span
      className="character-head"
      style={{ aspectRatio: mask.width / (mask.bottom - mask.top) }}
    >
      <img
        src={mask.src}
        alt=""
        draggable="false"
        style={{
          top: (-mask.top / (mask.bottom - mask.top)) * 100 + "%",
          clipPath: mask.clip,
        }}
      />
    </span>
  );
}
