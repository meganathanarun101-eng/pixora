import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { query } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ user: null });
  const result = await query(
    "SELECT vip_active, admin_sub_expiry FROM users WHERE mobile = $1",
    [session.mobile],
  );
  return NextResponse.json({ user: { ...session, ...(result.rows[0] ?? {}) } });
}
