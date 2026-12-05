import { renameTeam } from "@/lib/data";
import { getPlayer } from "@/lib/session";
import { body, fail, json, safe } from "@/lib/http";

export const POST = safe(async (req: Request) => {
  const me = await getPlayer();
  if (!me) return fail("Sign in first", 401);
  const { name } = await body<{ name: string }>(req);
  const clean = typeof name === "string" ? name.replace(/\s+/g, " ").trim() : "";
  if (clean.length > 28) return fail("Keep it under 28 characters");
  await renameTeam(me.teamId, clean);
  return json({ ok: true });
});
