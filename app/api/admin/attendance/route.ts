import { setPresent } from "@/lib/data";
import { PEOPLE_BY_ID } from "@/lib/roster";
import { isAdmin } from "@/lib/session";
import { body, fail, json, safe } from "@/lib/http";

export const POST = safe(async (req: Request) => {
  if (!(await isAdmin())) return fail("Admins only", 401);
  const { memberId, present } = await body<{ memberId: string; present: boolean }>(req);
  const person = typeof memberId === "string" ? PEOPLE_BY_ID.get(memberId) : undefined;
  if (!person || typeof present !== "boolean") return fail("Bad request");
  await setPresent(person.id, person.teamId, present);
  return json({ ok: true });
});
