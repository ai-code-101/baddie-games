import "server-only";
import { randomUUID } from "node:crypto";
import { getDb } from "./mongo";
import { ROSTER, ROSTER_BY_ID, memberId } from "./roster";
import {
  ATTENDANCE_POINTS_PER_BUDDY,
  categoryPoints,
  type Category,
  type TeamScore,
} from "./scoring";

/*
 * Collections (string _ids everywhere so writes are simple idempotent upserts):
 *   teams       { _id: "t07", number, customName?, updatedAt }
 *   attendance  { _id: memberId, teamId, present, updatedAt }
 *   votes       { _id: "pitch:t03:t07", category, voterTeamId, targetTeamId, rating, voterId, voterName, updatedAt }
 *   bonuses     { _id: uuid, teamId, points, reason, createdAt }
 *   settings    { _id: "event", pitchOpen, giftingOpen }
 */

type TeamDoc = { _id: string; number: number; customName?: string; updatedAt?: Date };
type AttendanceDoc = { _id: string; teamId: string; present: boolean; updatedAt: Date };
export type VoteDoc = {
  _id: string;
  category: Category;
  voterTeamId: string;
  targetTeamId: string;
  rating: number;
  voterId: string;
  voterName: string;
  updatedAt: Date;
};
export type BonusDoc = { _id: string; teamId: string; points: number; reason: string; createdAt: Date };
export type Settings = { pitchOpen: boolean; giftingOpen: boolean };
type SettingsDoc = Settings & { _id: string };

async function col() {
  const db = await getDb();
  return {
    teams: db.collection<TeamDoc>("teams"),
    attendance: db.collection<AttendanceDoc>("attendance"),
    votes: db.collection<VoteDoc>("votes"),
    bonuses: db.collection<BonusDoc>("bonuses"),
    settings: db.collection<SettingsDoc>("settings"),
  };
}

const g = globalThis as unknown as { _buddySeed?: Promise<void> };

/** Inserts the 25 teams once. Safe to call repeatedly. */
export function ensureSeeded() {
  if (!g._buddySeed) {
    g._buddySeed = (async () => {
      const c = await col();
      await Promise.all(
        ROSTER.map((t) =>
          c.teams.updateOne({ _id: t.id }, { $setOnInsert: { _id: t.id, number: t.number } }, { upsert: true }),
        ),
      );
      await c.settings.updateOne(
        { _id: "event" },
        { $setOnInsert: { _id: "event", pitchOpen: false, giftingOpen: false } },
        { upsert: true },
      );
    })().catch((err) => {
      g._buddySeed = undefined;
      throw err;
    });
  }
  return g._buddySeed;
}

// A tiny in-process cache so a room full of phones polling the board
// doesn't hammer the database. Any write clears it.
let boardCache: { at: number; value: Promise<Snapshot> } | null = null;
const BOARD_TTL_MS = 1500;
function invalidate() {
  boardCache = null;
}

export type Snapshot = { teams: TeamScore[]; settings: Settings; votes: VoteDoc[]; bonuses: BonusDoc[] };

export function getSnapshot(): Promise<Snapshot> {
  const now = Date.now();
  if (boardCache && now - boardCache.at < BOARD_TTL_MS) return boardCache.value;
  const value = loadSnapshot();
  boardCache = { at: now, value };
  value.catch(() => {
    if (boardCache?.value === value) boardCache = null;
  });
  return value;
}

async function loadSnapshot(): Promise<Snapshot> {
  await ensureSeeded();
  const c = await col();
  const [teamDocs, attendance, votes, bonuses, settingsDoc] = await Promise.all([
    c.teams.find({}).toArray(),
    c.attendance.find({}).toArray(),
    c.votes.find({}).toArray(),
    c.bonuses.find({}).toArray(),
    c.settings.findOne({ _id: "event" }),
  ]);

  const custom = new Map(teamDocs.map((d) => [d._id, d.customName]));
  const present = new Set(attendance.filter((a) => a.present).map((a) => a._id));

  const teams: TeamScore[] = ROSTER.map((t) => {
    const members = t.members.map((m) => {
      const id = memberId(m.name);
      return { id, name: m.name, short: m.short, present: present.has(id) };
    });
    const tally = (cat: Category) => {
      const vs = votes.filter((v) => v.targetTeamId === t.id && v.category === cat);
      const sum = vs.reduce((s, v) => s + v.rating, 0);
      return { pts: categoryPoints(sum, vs.length), avg: vs.length ? sum / vs.length : null, n: vs.length };
    };
    const pitch = tally("pitch");
    const gifting = tally("gifting");
    const attendancePts = members.filter((m) => m.present).length * ATTENDANCE_POINTS_PER_BUDDY;
    const bonus = bonuses.filter((b) => b.teamId === t.id).reduce((s, b) => s + b.points, 0);
    const customName = custom.get(t.id);
    return {
      id: t.id,
      number: t.number,
      name: customName || `${members[0].short} & ${members[1].short}`,
      customName: Boolean(customName),
      members,
      attendance: attendancePts,
      pitch: pitch.pts,
      gifting: gifting.pts,
      bonus,
      total: attendancePts + pitch.pts + gifting.pts + bonus,
      pitchAvg: pitch.avg,
      pitchVotes: pitch.n,
      giftingAvg: gifting.avg,
      giftingVotes: gifting.n,
      rank: 0,
    };
  });

  // Highest total first; ties share a rank (1, 2, 2, 4…), then team number.
  teams.sort((a, b) => b.total - a.total || a.number - b.number);
  teams.forEach((t, i) => {
    t.rank = i > 0 && teams[i - 1].total === t.total ? teams[i - 1].rank : i + 1;
  });

  return {
    teams,
    settings: { pitchOpen: Boolean(settingsDoc?.pitchOpen), giftingOpen: Boolean(settingsDoc?.giftingOpen) },
    votes,
    bonuses: bonuses.sort((a, b) => +b.createdAt - +a.createdAt),
  };
}

export async function castVote(input: {
  category: Category;
  voterTeamId: string;
  targetTeamId: string;
  rating: number;
  voterId: string;
  voterName: string;
}) {
  const c = await col();
  const _id = `${input.category}:${input.voterTeamId}:${input.targetTeamId}`;
  await c.votes.updateOne({ _id }, { $set: { ...input, updatedAt: new Date() } }, { upsert: true });
  invalidate();
}

export async function clearVote(category: Category, voterTeamId: string, targetTeamId: string) {
  const c = await col();
  await c.votes.deleteOne({ _id: `${category}:${voterTeamId}:${targetTeamId}` });
  invalidate();
}

export async function setPresent(id: string, teamId: string, present: boolean) {
  const c = await col();
  await c.attendance.updateOne({ _id: id }, { $set: { teamId, present, updatedAt: new Date() } }, { upsert: true });
  invalidate();
}

export async function setVoting(category: Category, open: boolean) {
  await ensureSeeded();
  const c = await col();
  const field = category === "pitch" ? "pitchOpen" : "giftingOpen";
  await c.settings.updateOne({ _id: "event" }, { $set: { [field]: open } }, { upsert: true });
  invalidate();
}

export async function addBonus(teamId: string, points: number, reason: string) {
  const c = await col();
  await c.bonuses.insertOne({ _id: randomUUID(), teamId, points, reason, createdAt: new Date() });
  invalidate();
}

export async function removeBonus(id: string) {
  const c = await col();
  await c.bonuses.deleteOne({ _id: id });
  invalidate();
}

export async function renameTeam(teamId: string, name: string) {
  if (!ROSTER_BY_ID.has(teamId)) throw new Error("Unknown team");
  await ensureSeeded();
  const c = await col();
  await c.teams.updateOne({ _id: teamId }, { $set: { customName: name, updatedAt: new Date() } });
  invalidate();
}
