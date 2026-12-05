import { redirect } from "next/navigation";
import { PEOPLE_BY_ID } from "@/lib/roster";
import { getPlayer } from "@/lib/session";
import { playPayload } from "@/lib/views";
import { DbDown } from "@/components/db-down";
import { PlayClient } from "./play-client";

export default async function PlayPage() {
  const me = await getPlayer();
  if (!me) redirect("/");
  const buddy = PEOPLE_BY_ID.get(me.buddyId)!;
  let initial;
  try {
    initial = await playPayload(me, buddy.name);
  } catch (err) {
    console.error(err);
    return <DbDown />;
  }
  return <PlayClient initial={initial} />;
}
