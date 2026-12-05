import { setVoting } from "@/lib/data";
import { isCategory } from "@/lib/scoring";
import { isAdmin } from "@/lib/session";
import { body, fail, json, safe } from "@/lib/http";

export const POST = safe(async (req: Request) => {
  if (!(await isAdmin())) return fail("Admins only", 401);
  const { category, open } = await body<{ category: string; open: boolean }>(req);
  if (!isCategory(category) || typeof open !== "boolean") return fail("Bad request");
  await setVoting(category, open);
  return json({ ok: true });
});
