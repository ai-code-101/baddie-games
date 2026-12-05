export const CATEGORIES = ["pitch", "gifting"] as const;
export type Category = (typeof CATEGORIES)[number];

export const ATTENDANCE_POINTS_PER_BUDDY = 50;
export const RATING_MAX = 5;
/** Average rating (1–5) × 20 → up to 100 points per category. */
export const RATING_MULTIPLIER = 20;

export const CATEGORY_META: Record<
  Category,
  { label: string; verb: string; blurb: string; scale: [string, string, string, string, string] }
> = {
  pitch: {
    label: "Idea Pitch",
    verb: "Rate the pitch",
    blurb: "How well did the pair present their buddy's business?",
    scale: ["Didn't land", "Fair", "Solid", "Compelling", "Show-stopper"],
  },
  gifting: {
    label: "Gifting",
    verb: "Rate the gift",
    blurb: "How thoughtful and memorable was the gift?",
    scale: ["Token", "Nice", "Thoughtful", "Delightful", "Unforgettable"],
  },
};

export function isCategory(v: unknown): v is Category {
  return typeof v === "string" && (CATEGORIES as readonly string[]).includes(v);
}

export type TeamScore = {
  id: string;
  number: number;
  name: string;
  customName: boolean;
  members: { id: string; name: string; short: string; present: boolean }[];
  attendance: number;
  pitch: number;
  gifting: number;
  bonus: number;
  total: number;
  pitchAvg: number | null;
  pitchVotes: number;
  giftingAvg: number | null;
  giftingVotes: number;
  rank: number;
};

export function categoryPoints(sum: number, count: number) {
  if (!count) return 0;
  return Math.round((sum / count) * RATING_MULTIPLIER);
}
