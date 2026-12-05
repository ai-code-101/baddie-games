import { PEOPLE_BY_ID, matchesBuddy } from "@/lib/roster";
import { startPlayerSession } from "@/lib/session";
import { body, fail, json, safe } from "@/lib/http";

export const POST = safe(async (req: Request) => {
  const { id, buddy } = await body<{ id: string; buddy: string }>(req);
  const person = typeof id === "string" ? PEOPLE_BY_ID.get(id) : undefined;
  if (!person) return fail("Pick your name from the list.");
  const buddyPerson = PEOPLE_BY_ID.get(person.buddyId)!;
  if (typeof buddy !== "string" || !matchesBuddy(buddy, buddyPerson.name)) {
    return fail("That's not your buddy's name. Use at least their first and last name.", 401);
  }
  await startPlayerSession(person.id);
  return json({ ok: true });
});
