import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { cookieName, createSessionValue } from "@/lib/session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: { mobile?: unknown; otp?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ detail: "Invalid request body." }, { status: 400 });
  }
  const mobile = typeof body.mobile === "string" ? body.mobile.trim() : "";
  const otp = typeof body.otp === "string" ? body.otp.trim() : "";
  if (!/^\d{10}$/.test(mobile) || !/^\d{4}$/.test(otp)) {
    return NextResponse.json({ detail: "Enter the 10-digit mobile and 4-digit OTP." }, { status: 400 });
  }

  const result = await query<{ role: "user" | "admin" }>(
    `SELECT role FROM users
     WHERE mobile = $1 AND otp = $2 AND otp_expires_at > NOW()`,
    [mobile, otp],
  );
  const user = result.rows[0];
  if (!user) return NextResponse.json({ detail: "OTP is invalid or expired." }, { status: 401 });

  await query(
    "UPDATE users SET otp = NULL, otp_expires_at = NULL WHERE mobile = $1",
    [mobile],
  );
  const response = NextResponse.json({ verified: true, mobile, role: user.role });
  response.cookies.set(cookieName, createSessionValue(mobile, user.role), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}
