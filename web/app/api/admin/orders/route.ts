import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/session";

export const runtime = "nodejs";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ detail: "Admin login required." }, { status: 401 });
  }
  const result = await query(
    `SELECT id, mobile, item_name AS item, price, shop, status,
            to_char(created_at, 'DD Mon YYYY, HH12:MI AM') AS time
     FROM orders ORDER BY id DESC`,
  );
  return NextResponse.json(result.rows);
}
