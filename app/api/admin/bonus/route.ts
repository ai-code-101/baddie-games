import { addBonus, removeBonus } from "@/lib/data";
import { ROSTER_BY_ID } from "@/lib/roster";
import { isAdmin } from "@/lib/session";
import { body, fail, json, safe } from "@/lib/http";

export const POST = safe(async (req: Request) => {
  if (!(await isAdmin())) return fail("Admins only", 401);
  const { teamId, points, reason } = await body<{ teamId: string; points: number; reason: string }>(req);
  if (typeof teamId !== "string" || !ROSTER_BY_ID.has(teamId)) return fail("Pick a team");
  if (typeof points !== "number" || !Number.isInteger(points) || points === 0 || Math.abs(points) > 500) {
    return fail("Points must be a whole number between -500 and 500, not zero");
  }
  const why = typeof reason === "string" ? reason.trim().slice(0, 80) : "";
  await addBonus(teamId, points, why || (points > 0 ? "Bonus" : "Deduction"));
  return json({ ok: true });
});

export const DELETE = safe(async (req: Request) => {
  if (!(await isAdmin())) return fail("Admins only", 401);
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return fail("Missing id");
  await removeBonus(id);
  return json({ ok: true });
});
