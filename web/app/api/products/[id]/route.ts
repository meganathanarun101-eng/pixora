import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/session";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

async function adminOnly() {
  const session = await getSession();
  return session?.role === "admin";
}

export async function PUT(request: Request, context: RouteContext) {
  if (!(await adminOnly())) {
    return NextResponse.json({ detail: "Admin login required." }, { status: 401 });
  }
  const id = Number((await context.params).id);
  const body = await request.json();
  const price = Number(body.price);
  if (!Number.isInteger(id) || id < 1 || !Number.isInteger(price) || price < 1) {
    return NextResponse.json({ detail: "Enter a valid product and price." }, { status: 400 });
  }
  await query("UPDATE products SET price = $1 WHERE id = $2", [price, id]);
  return NextResponse.json({ message: "Product price updated." });
}

export async function DELETE(_request: Request, context: RouteContext) {
  if (!(await adminOnly())) {
    return NextResponse.json({ detail: "Admin login required." }, { status: 401 });
  }
  const id = Number((await context.params).id);
  if (!Number.isInteger(id) || id < 1) {
    return NextResponse.json({ detail: "Invalid product id." }, { status: 400 });
  }
  await query("DELETE FROM products WHERE id = $1", [id]);
  return NextResponse.json({ message: "Product deleted." });
}
