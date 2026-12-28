export default function DecorativeAccents({ paused }: { paused: boolean }) {
  return (
    <div
      className={"decorative-accents" + (paused ? " paused" : "")}
      aria-hidden="true"
    >
      <span className="accent star rose">✦</span>
      <span className="accent ring sky" />
      <span className="accent dot sage" />
      <span className="accent star sky">✧</span>
      <span className="accent pill rose" />
      <span className="accent star sage">✦</span>
      <span className="accent dot lavender" />
      <span className="accent ring sage" />
    </div>
  );
}
