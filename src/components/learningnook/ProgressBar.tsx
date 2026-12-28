export default function ProgressBar({ percent, label }: { percent: number; label: string }) {
  return (
    <div
      className="ln-progress"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <span style={{ width: `${percent}%` }} />
    </div>
  );
}
