import { castVote, clearVote, getSnapshot } from "@/lib/data";
import { ROSTER_BY_ID } from "@/lib/roster";
import { isCategory, RATING_MAX } from "@/lib/scoring";
import { getPlayer } from "@/lib/session";
import { body, fail, json, safe } from "@/lib/http";

export const POST = safe(async (req: Request) => {
  const me = await getPlayer();
  if (!me) return fail("Sign in to vote", 401);
  const { category, targetTeamId, rating } = await body<{ category: string; targetTeamId: string; rating: number | null }>(req);
  if (!isCategory(category)) return fail("Unknown category");
  if (typeof targetTeamId !== "string" || !ROSTER_BY_ID.has(targetTeamId)) return fail("Unknown team");
  if (targetTeamId === me.teamId) return fail("You can't rate your own team");

  const { settings } = await getSnapshot();
  const open = category === "pitch" ? settings.pitchOpen : settings.giftingOpen;
  if (!open) return fail("Voting for this round is closed", 409);

  if (rating === null) {
    await clearVote(category, me.teamId, targetTeamId);
    return json({ ok: true });
  }
  if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > RATING_MAX) {
    return fail(`Rating must be 1–${RATING_MAX}`);
  }
  await castVote({ category, voterTeamId: me.teamId, targetTeamId, rating, voterId: me.id, voterName: me.name });
  return json({ ok: true });
});
