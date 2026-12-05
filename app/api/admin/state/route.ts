import { isAdmin } from "@/lib/session";
import { fail, json, safe } from "@/lib/http";
import { adminPayload } from "@/lib/views";

export const GET = safe(async () => {
  if (!(await isAdmin())) return fail("Admins only", 401);
  return json(await adminPayload());
});
