import { json, safe } from "@/lib/http";
import { boardPayload } from "@/lib/views";

export const GET = safe(async () => json(await boardPayload()));
