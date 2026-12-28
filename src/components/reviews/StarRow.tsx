import type { Rating } from "../../services/types";

const PATH = "M12 2.2l2.9 6.2 6.8.8-5 4.7 1.3 6.7L12 17.1 6 20.6l1.3-6.7-5-4.7 6.8-.8z";

/** Read-only row of five stars with a text alternative ("4 out of 5 stars"). */
export default function StarRow({ rating, color, size = 22 }: { rating: Rating; color: string; size?: number }) {
  return (
    <span className="pg-stars" role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d={PATH} fill={n <= rating ? color : "#fff"} stroke="#292b25" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      ))}
    </span>
  );
}
