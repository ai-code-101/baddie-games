import { getPlayer } from "@/lib/session";
import { boardPayload } from "@/lib/views";
import { DbDown } from "@/components/db-down";
import { LiveBoard } from "./live-board";

export const metadata = { title: "Leaderboard · The Buddy Games" };

export default async function LeaderboardPage() {
  const me = await getPlayer();
  let initial;
  try {
    initial = await boardPayload();
  } catch (err) {
    console.error(err);
    return <DbDown />;
  }
  return <LiveBoard initial={initial} me={me ? { name: me.name, teamId: me.teamId } : null} />;
}
