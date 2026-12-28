import { Lock, Trophy } from "lucide-react";
import { ACHIEVEMENTS, type Progress } from "../../lib/progress";

export default function AchievementList({ progress }: { progress: Progress }) {
  return (
    <ul className="ln-achievements">
      {ACHIEVEMENTS.map((a) => {
        const date = progress.achievements[a.id];
        return (
          <li key={a.id} className={date ? "unlocked" : "locked"}>
            <span className="ln-badge" aria-hidden="true">
              {date ? <Trophy size={22} /> : <Lock size={20} />}
            </span>
            <div>
              <strong>{a.title}</strong>
              <p>{a.description}</p>
              <span className="ln-badge-state">{date ? "Unlocked" : "Locked"}</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
