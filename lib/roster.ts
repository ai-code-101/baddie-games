// Source: "BNI ACHIEVERS, OCT 26-MAR 27 — Buddy/Mentorship List Pairing".
// Names are title-cased for display; each pair is one team.

export type RosterMember = { name: string; short: string };
export type RosterTeam = { id: string; number: number; members: [RosterMember, RosterMember] };

const PAIRS: [string, string][] = [
  ["Anne Mwangi", "Grace Mutanu"],
  ["Nderitu Mwangi", "Chukwuwezam Obanor"],
  ["Philip Kisaka", "Samuel Kihara"],
  ["Sarah Kuria", "Justus Mutuku"],
  ["Anvil Ondiwo", "Dr Advait Dalwadi"],
  ["Cleofa Mnene", "Melvin Mungai"],
  ["Margaret Wangeci", "Jane Munyiri"],
  ["Cecilia Kabura Ngonyo", "Mercy Njeri Gacari"],
  ["Polly Mbuthia", "DJ Kush Kuria"],
  ["James Mbogo", "Kimathi Kung'u"],
  ["Anne Ndegwa", "Thomas Ngare"],
  ["Thomas Muraya", "Dennis Gathii"],
  ["Victor Mulindi", "Kimani Mbugua"],
  ["Alice Gathii Muiruri", "Mohammed Mustafa"],
  ["Muiruri Ndungu", "Ken Kairu"],
  ["Robert Muriuki", "Mundia Geteria"],
  ["Fredrick Gicheru Ngene", "Nicoleta King'ori"],
  ["Naomi Njeri Nginya", "Esther Mugure"],
  ["Bernice Cheptoo Chesire", "Murtaza H Najmi"],
  ["Fidelina Mueni Nzonzi", "Charles Peter Mwangi"],
  ["Iddah Rasanga", "Martin Nyaga"],
  ["Mariya Murtaza", "Caroline Kanja"],
  ["Emma Kaari", "Simon Ngure"],
  ["Agnes Kimani", "Wahome Muriuki"],
  ["Florence Ndeto", "Boaz Oyamo"],
];

function shortName(full: string) {
  if (full.startsWith("Dr ")) return full.split(" ")[1];
  if (full.startsWith("DJ ")) return full.split(" ").slice(0, 2).join(" ");
  return full.split(" ")[0];
}

export const ROSTER: RosterTeam[] = PAIRS.map(([a, b], i) => ({
  id: `t${String(i + 1).padStart(2, "0")}`,
  number: i + 1,
  members: [
    { name: a, short: shortName(a) },
    { name: b, short: shortName(b) },
  ],
}));

export function memberId(name: string) {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export type Person = { id: string; name: string; short: string; teamId: string; buddyId: string };

export const PEOPLE: Person[] = ROSTER.flatMap((t) => {
  const [a, b] = t.members;
  return [
    { id: memberId(a.name), name: a.name, short: a.short, teamId: t.id, buddyId: memberId(b.name) },
    { id: memberId(b.name), name: b.name, short: b.short, teamId: t.id, buddyId: memberId(a.name) },
  ];
});

export const PEOPLE_BY_ID = new Map(PEOPLE.map((p) => [p.id, p]));
export const ROSTER_BY_ID = new Map(ROSTER.map((t) => [t.id, t]));

const HONORIFICS = new Set(["dr", "mr", "mrs", "ms", "prof", "eng", "dj"]);

function tokens(s: string) {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’`]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 1 && !HONORIFICS.has(t));
}

/**
 * The "password" is your buddy's name. Forgiving on case, punctuation, order,
 * titles and middle names, but you must give at least two of their names.
 */
export function matchesBuddy(input: string, buddyName: string) {
  const want = new Set(tokens(buddyName));
  const got = [...new Set(tokens(input))];
  if (got.length < Math.min(2, want.size)) return false;
  return got.every((t) => want.has(t));
}
