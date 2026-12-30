import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ detail: "Admin login required." }, { status: 401 });
  }
  const id = Number((await context.params).id);
  const body = await request.json();
  const status = typeof body.status === "string" ? body.status.trim() : "";
  const allowed = ["Pending", "Packed", "Shipped", "Delivered", "Cancelled", "Confirmed (SMS Sent)", "Confirmed (SMS Failed)", "Confirmed (Demo SMS)"];
  if (!Number.isInteger(id) || id < 1 || !allowed.includes(status)) {
    return NextResponse.json({ detail: "Invalid order status update." }, { status: 400 });
  }
  await query("UPDATE orders SET status = $1 WHERE id = $2", [status, id]);
  return NextResponse.json({ message: "Order status updated." });
}
