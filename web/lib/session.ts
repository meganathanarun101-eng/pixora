import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export type Session = { mobile: string; role: "user" | "admin"; expires: number };
const cookieName = "pixora_session";

function secret() {
  const value = process.env.SESSION_SECRET;
  if (!value) throw new Error("SESSION_SECRET is not configured.");
  return value;
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function createSessionValue(mobile: string, role: Session["role"]) {
  const payload = Buffer.from(
    JSON.stringify({ mobile, role, expires: Date.now() + 1000 * 60 * 60 * 24 * 7 }),
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export async function getSession(): Promise<Session | null> {
  const value = (await cookies()).get(cookieName)?.value;
  if (!value) return null;
  const [payload, signature] = value.split(".");
  if (!payload || !signature) return null;

  const expected = Buffer.from(sign(payload));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as Session;
    if (
      typeof data.mobile !== "string" ||
      (data.role !== "user" && data.role !== "admin") ||
      typeof data.expires !== "number" ||
      data.expires <= Date.now()
    ) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export { cookieName };
