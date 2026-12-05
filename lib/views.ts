import "server-only";
import { getSnapshot } from "./data";
import type { Person } from "./roster";
import type { Category, TeamScore } from "./scoring";

export type BoardPayload = { teams: TeamScore[]; settings: { pitchOpen: boolean; giftingOpen: boolean }; at: number };

export async function boardPayload(): Promise<BoardPayload> {
  const s = await getSnapshot();
  return { teams: s.teams, settings: s.settings, at: Date.now() };
}

export type Ballot = Record<string, { rating: number; by: string }>;

export type PlayPayload = BoardPayload & {
  me: { id: string; name: string; short: string; teamId: string; buddyName: string };
  ballots: Record<Category, Ballot>;
};

export async function playPayload(me: Person, buddyName: string): Promise<PlayPayload> {
  const s = await getSnapshot();
  const ballots: Record<Category, Ballot> = { pitch: {}, gifting: {} };
  for (const v of s.votes) {
    if (v.voterTeamId !== me.teamId) continue;
    ballots[v.category][v.targetTeamId] = { rating: v.rating, by: v.voterId === me.id ? "you" : v.voterName.split(" ")[0] };
  }
  return {
    teams: s.teams,
    settings: s.settings,
    at: Date.now(),
    me: { id: me.id, name: me.name, short: me.short, teamId: me.teamId, buddyName },
    ballots,
  };
}

export type AdminPayload = BoardPayload & {
  bonuses: { id: string; teamId: string; points: number; reason: string; createdAt: string }[];
  ballotsCast: Record<Category, number>;
};

export async function adminPayload(): Promise<AdminPayload> {
  const s = await getSnapshot();
  return {
    teams: s.teams,
    settings: s.settings,
    at: Date.now(),
    bonuses: s.bonuses.map((b) => ({
      id: b._id,
      teamId: b.teamId,
      points: b.points,
      reason: b.reason,
      createdAt: new Date(b.createdAt).toISOString(),
    })),
    ballotsCast: {
      pitch: s.votes.filter((v) => v.category === "pitch").length,
      gifting: s.votes.filter((v) => v.category === "gifting").length,
    },
  };
}
