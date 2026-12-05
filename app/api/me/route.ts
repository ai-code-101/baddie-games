import { PEOPLE_BY_ID } from "@/lib/roster";
import { getPlayer } from "@/lib/session";
import { fail, json, safe } from "@/lib/http";
import { playPayload } from "@/lib/views";

export const GET = safe(async () => {
  const me = await getPlayer();
  if (!me) return fail("Not signed in", 401);
  return json(await playPayload(me, PEOPLE_BY_ID.get(me.buddyId)!.name));
});
