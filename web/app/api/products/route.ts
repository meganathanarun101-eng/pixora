import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/session";

export const runtime = "nodejs";

export async function GET() {
  const result = await query(
    "SELECT id, name, category, price, shop, wall_color FROM products ORDER BY id",
  );
  return NextResponse.json(result.rows);
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ detail: "Admin login required." }, { status: 401 });
  }
  const body = await request.json();
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const category = typeof body.category === "string" ? body.category.trim() : "";
  const shop = typeof body.shop === "string" ? body.shop.trim() : "";
  const price = Number(body.price);
  const wallColor = typeof body.wall_color === "string" ? body.wall_color : "Any";
  if (!name || !category || !shop || !Number.isInteger(price) || price < 1) {
    return NextResponse.json({ detail: "Enter a name, category, shop, and valid price." }, { status: 400 });
  }
  const result = await query(
    `INSERT INTO products (name, category, price, shop, wall_color)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [name, category, price, shop, wallColor],
  );
  return NextResponse.json({ message: "Product added.", id: result.rows[0].id });
}
