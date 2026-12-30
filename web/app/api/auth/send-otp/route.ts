import { randomInt } from "node:crypto";
import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { sendSms } from "@/lib/sms";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: { mobile?: unknown; role?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ detail: "Invalid request body." }, { status: 400 });
  }

  const mobile = typeof body.mobile === "string" ? body.mobile.trim() : "";
  const role = body.role === "admin" ? "admin" : "user";
  if (!/^\d{10}$/.test(mobile)) {
    return NextResponse.json({ detail: "Enter a valid 10-digit mobile number." }, { status: 400 });
  }
  if (
    role === "admin" &&
    !process.env.ADMIN_MOBILES?.split(",").map((number) => number.trim()).includes(mobile)
  ) {
    return NextResponse.json({ detail: "This number is not enabled for admin access." }, { status: 403 });
  }

  const otp = String(randomInt(1000, 10000));
  let sms: Awaited<ReturnType<typeof sendSms>>;
  try {
    sms = await sendSms(mobile, `Your Pixora login OTP is ${otp}. Do not share it with anyone.`);
  } catch (error) {
    console.error("OTP delivery failed:", error);
    return NextResponse.json({ detail: "SMS could not be sent. Check the SMS provider settings and delivery report." }, { status: 502 });
  }

  await query(
    `INSERT INTO users (mobile, role, otp, otp_expires_at)
     VALUES ($1, $2, $3, NOW() + INTERVAL '5 minutes')
     ON CONFLICT (mobile) DO UPDATE
     SET role = EXCLUDED.role, otp = EXCLUDED.otp, otp_expires_at = EXCLUDED.otp_expires_at`,
    [mobile, role, otp],
  );
  return NextResponse.json({
    message: sms.mode === "demo" ? "Demo OTP generated." : "OTP request accepted by SMS provider.",
    sms_sent: sms.sent,
    ...(sms.mode === "demo" ? { demo_otp: otp } : {}),
  });
}
