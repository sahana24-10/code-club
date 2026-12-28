import type { CompanionId } from "../../data/companions";
import type { Rating } from "../../services/types";

export interface RatingOption {
  value: Rating;
  label: string;
  /** Short line shown under the star. */
  hint: string;
  /** Friendly message shown with the character's reaction. Never negative toward the person. */
  message: string;
  companion: CompanionId;
  expression: string;
  tone: "blue" | "pink" | "green";
}

export const RATINGS: RatingOption[] = [
  { value: 1, label: "Not Great", hint: "We can do better", message: "Thank you for being honest! Tell us what went wrong and we'll work on it.", companion: "bubbles", expression: "confused", tone: "blue" },
  { value: 2, label: "Could Be Better", hint: "Let's improve it", message: "Thanks for telling us! We'd love to know what would make it better.", companion: "blossom", expression: "thinking", tone: "pink" },
  { value: 3, label: "It Was Okay", hint: "A good start", message: "Okay is a good start! Help us turn it into great.", companion: "buttercup", expression: "idle", tone: "green" },
  { value: 4, label: "Really Good", hint: "So glad!", message: "Yay! We're so happy you're enjoying it!", companion: "bubbles", expression: "happy", tone: "blue" },
  { value: 5, label: "Absolutely Loved It!", hint: "You made our day", message: "WOW! You just made our whole day!", companion: "blossom", expression: "celebrating", tone: "pink" },
];

export const ratingOption = (value: number | null): RatingOption | null => RATINGS.find((r) => r.value === value) ?? null;
