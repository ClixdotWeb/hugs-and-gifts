/**
 * The admin session: a cookie holding an expiry time and an HMAC signature of it, keyed by the
 * admin email and password (ADMIN_EMAIL, ADMIN_PASSWORD) — so changing either signs everyone out. Uses Web Crypto,
 * so it works in proxy.ts as well as in server actions.
 */
export const ADMIN_COOKIE = "hg_admin";
export const SESSION_HOURS = 12;

const enc = new TextEncoder();

async function hmac(message: string) {
  const secret = `${(process.env.ADMIN_EMAIL ?? "").trim().toLowerCase()}::${process.env.ADMIN_PASSWORD ?? ""}::${process.env.ADMIN_SESSION_SECRET ?? "hugs-and-gifts-admin"}`;
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function createSession() {
  const exp = Date.now() + SESSION_HOURS * 3600_000;
  return `${exp}.${await hmac(`admin.${exp}`)}`;
}

export async function verifySession(token?: string) {
  if (!token || !process.env.ADMIN_PASSWORD || !process.env.ADMIN_EMAIL) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const expected = await hmac(`admin.${exp}`);
  // constant-time compare
  if (expected.length !== sig.length) return false;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}
