import { Pause, Play, RotateCcw, SkipBack, SkipForward } from "lucide-react";

export type Speed = "slow" | "normal" | "fast";
export const SPEED_MS: Record<Speed, number> = { slow: 2600, normal: 1700, fast: 900 };

interface Props {
  index: number;
  total: number;
  playing: boolean;
  atStart: boolean;
  atEnd: boolean;
  speed: Speed;
  onPlay: () => void;
  onPause: () => void;
  onNext: () => void;
  onPrev: () => void;
  onReset: () => void;
  onSeek: (index: number) => void;
  onSpeed: (speed: Speed) => void;
}

export default function PlaybackControls(p: Props) {
  return (
    <div className="vl-controls" role="group" aria-label="Playback controls">
      <div className="vl-buttons">
        <button type="button" className="sp-btn" onClick={p.onPrev} disabled={p.atStart}>
          <SkipBack size={18} aria-hidden="true" /> Previous Step
        </button>
        <button type="button" className="sp-btn sp-btn-primary" onClick={p.onPlay} disabled={p.playing}>
          <Play size={18} aria-hidden="true" /> {p.atEnd ? "Replay" : "Play"}
        </button>
        <button type="button" className="sp-btn" onClick={p.onPause} disabled={!p.playing}>
          <Pause size={18} aria-hidden="true" /> Pause
        </button>
        <button type="button" className="sp-btn" onClick={p.onNext} disabled={p.atEnd}>
          Next Step <SkipForward size={18} aria-hidden="true" />
        </button>
        <button type="button" className="sp-btn" onClick={p.onReset} disabled={p.atStart && !p.playing}>
          <RotateCcw size={18} aria-hidden="true" /> Reset
        </button>
      </div>
      <div className="vl-scrub">
        <label htmlFor="vl-step">
          Step {p.index + 1} of {p.total}
        </label>
        <input
          id="vl-step"
          type="range"
          min={0}
          max={p.total - 1}
          value={p.index}
          onChange={(e) => p.onSeek(Number(e.target.value))}
          aria-valuetext={`Step ${p.index + 1} of ${p.total}`}
        />
        <label className="vl-speed">
          Speed
          <select value={p.speed} onChange={(e) => p.onSpeed(e.target.value as Speed)}>
            <option value="slow">Slow</option>
            <option value="normal">Normal</option>
            <option value="fast">Fast</option>
          </select>
        </label>
      </div>
    </div>
  );
}
