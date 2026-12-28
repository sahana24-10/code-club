import { Trophy, X } from "lucide-react";
import { useNook } from "../../context/NookContext";

export default function AchievementToast() {
  const { toast, dismissToast } = useNook();
  if (!toast) return null;
  return (
    <div className="ln-toast" role="status">
      <Trophy size={22} aria-hidden="true" />
      <span>
        <strong>Achievement unlocked: {toast.title}</strong>
        <small>{toast.description}</small>
      </span>
      <button type="button" onClick={dismissToast} aria-label="Dismiss">
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
