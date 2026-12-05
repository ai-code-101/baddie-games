import { checkAdminCredentials, startAdminSession } from "@/lib/session";
import { body, fail, json } from "@/lib/http";

export async function POST(req: Request) {
  const { username, password } = await body<{ username: string; password: string }>(req);
  if (typeof username !== "string" || typeof password !== "string" || !checkAdminCredentials(username, password)) {
    return fail("Wrong username or password", 401);
  }
  await startAdminSession();
  return json({ ok: true });
}
