import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { ConfigError } from "./http";
import { PEOPLE_BY_ID, type Person } from "./roster";

const PLAYER_COOKIE = "bg_player";
const ADMIN_COOKIE = "bg_admin";
const MAX_AGE = 60 * 60 * 24 * 7; // a week covers the event and any follow-up

function secret() {
  const s = process.env.SESSION_SECRET || process.env.MONGODB_URI;
  if (!s) {
    throw new ConfigError(
      "Server setup problem: SESSION_SECRET is missing. The app isn't reading .env. Put .env in the project folder and restart the server.",
    );
  }
  return createHash("sha256").update(`buddy-games:${s}`).digest();
}

function sign(payload: object) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const mac = createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${mac}`;
}

function verify<T>(token: string | undefined): T | null {
  if (!token) return null;
  const [body, mac] = token.split(".");
  if (!body || !mac) return null;
  const expected = createHmac("sha256", secret()).update(body).digest();
  const given = Buffer.from(mac, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString()) as T;
  } catch {
    return null;
  }
}

const cookieOpts = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: MAX_AGE,
};

export async function getPlayer(): Promise<Person | null> {
  const data = verify<{ id: string }>((await cookies()).get(PLAYER_COOKIE)?.value);
  return (data && PEOPLE_BY_ID.get(data.id)) || null;
}

export async function startPlayerSession(id: string) {
  (await cookies()).set(PLAYER_COOKIE, sign({ id }), cookieOpts);
}

export async function endPlayerSession() {
  (await cookies()).delete(PLAYER_COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  return Boolean(verify<{ admin: true }>((await cookies()).get(ADMIN_COOKIE)?.value)?.admin);
}

export async function startAdminSession() {
  (await cookies()).set(ADMIN_COOKIE, sign({ admin: true }), { ...cookieOpts, maxAge: 60 * 60 * 12 });
}

export async function endAdminSession() {
  (await cookies()).delete(ADMIN_COOKIE);
}

export function checkAdminCredentials(username: string, password: string) {
  const u = process.env.ADMIN_USERNAME || "admin";
  const p = process.env.ADMIN_PASSWORD || "admin";
  const eq = (a: string, b: string) => {
    const ha = createHash("sha256").update(a).digest();
    const hb = createHash("sha256").update(b).digest();
    return timingSafeEqual(ha, hb);
  };
  return eq(username.trim(), u) && eq(password, p);
}
