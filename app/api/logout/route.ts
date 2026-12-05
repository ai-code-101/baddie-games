import { endPlayerSession } from "@/lib/session";
import { json } from "@/lib/http";

export async function POST() {
  await endPlayerSession();
  return json({ ok: true });
}
