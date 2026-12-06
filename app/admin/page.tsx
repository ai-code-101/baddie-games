import { isAdmin } from "@/lib/session";
import { adminPayload } from "@/lib/views";
import { DbDown } from "@/components/db-down";
import { AdminConsole } from "./admin-console";
import { AdminLogin } from "./admin-login";

export const metadata = { title: "Host console · The Buddy Games" };

export default async function AdminPage() {
  if (!(await isAdmin())) return <AdminLogin />;
  let initial;
  try {
    initial = await adminPayload();
  } catch (err) {
    console.error(err);
    return <DbDown />;
  }
  return <AdminConsole initial={initial} />;
}
