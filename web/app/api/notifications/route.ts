import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/session";

export const runtime = "nodejs";

export async function GET() {
  const result = await query(
    `SELECT message, to_char(created_at, 'DD Mon YYYY, HH12:MI AM') AS time
     FROM notifications ORDER BY id DESC LIMIT 10`,
  );
  return NextResponse.json(result.rows);
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ detail: "Admin login required." }, { status: 401 });
  }
  const body = await request.json();
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message || message.length > 500) {
    return NextResponse.json({ detail: "Enter a notification under 500 characters." }, { status: 400 });
  }
  await query("INSERT INTO notifications (message) VALUES ($1)", [message]);
  return NextResponse.json({ message: "Notification broadcast." });
}
