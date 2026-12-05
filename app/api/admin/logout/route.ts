import { endAdminSession } from "@/lib/session";
import { json } from "@/lib/http";

export async function POST() {
  await endAdminSession();
  return json({ ok: true });
}
