import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/session";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ mobile: string }> }) {
  const session = await getSession();
  const mobile = (await context.params).mobile;
  if (!session || (session.mobile !== mobile && session.role !== "admin")) {
    return NextResponse.json({ detail: "Not authorized." }, { status: 403 });
  }
  const result = await query(
    `SELECT id, item_name AS item, price, shop, status,
            to_char(created_at, 'DD Mon YYYY, HH12:MI AM') AS time
     FROM orders WHERE mobile = $1 ORDER BY id DESC`,
    [mobile],
  );
  return NextResponse.json(result.rows);
}
