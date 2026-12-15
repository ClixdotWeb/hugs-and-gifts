import { cookies } from "next/headers";
import { ADMIN_COOKIE, verifySession } from "./session";

/** every dashboard action checks the session itself (the proxy only guards page loads) */
export async function requireAdmin() {
  const jar = await cookies();
  if (!(await verifySession(jar.get(ADMIN_COOKIE)?.value))) throw new Error("Your session has ended. Please sign in again.");
}
