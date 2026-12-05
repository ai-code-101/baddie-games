import { PEOPLE_BY_ID, matchesBuddy } from "@/lib/roster";
import { startPlayerSession } from "@/lib/session";
import { body, fail, json, safe } from "@/lib/http";

export const POST = safe(async (req: Request) => {
  const { id, buddyId, buddy } = await body<{ id: string; buddyId: string; buddy: string }>(req);
  const person = typeof id === "string" ? PEOPLE_BY_ID.get(id) : undefined;
  if (!person) return fail("Pick your name from the list.");
  // The sign-in form sends the buddy picked from the list; a typed name is still accepted.
  const ok =
    typeof buddyId === "string"
      ? buddyId === person.buddyId
      : typeof buddy === "string" && matchesBuddy(buddy, PEOPLE_BY_ID.get(person.buddyId)!.name);
  if (!ok) {
    return fail("That's not your buddy. Pick the person you were paired with on the buddy list.", 401);
  }
  await startPlayerSession(person.id);
  return json({ ok: true });
});
